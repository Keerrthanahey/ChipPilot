"""API integration tests.

Upload + optimize + results with the hardware layer replaced by fakes so the
tests run anywhere. The orchestration pipeline (baseline, candidates,
validation, evaluation, selection, OpenROAD, final JSON) is exercised for real.
"""

import sys
import time
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(REPO / "backend"))

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.config import settings  # noqa: E402
from app.main import app  # noqa: E402
from app.models import CandidateRecord, HardwareEvaluation, PhysicalDesignResult, PPAMetrics  # noqa: E402
from app.services.search_engine import SearchEngine  # noqa: E402
from app.storage.store import JobStore  # noqa: E402


def fake_evaluator(rtl_path, top_module, job_dir, candidate_id):
    if "pipelined" in top_module:
        return HardwareEvaluation(
            status="COMPLETED",
            metrics=PPAMetrics(area=5391.4, wns=3.869, timing_met=True, tns=0.0),
        )
    if candidate_id == "original":
        return HardwareEvaluation(
            status="COMPLETED",
            metrics=PPAMetrics(area=4076.4096, wns=-2.462, timing_met=False, tns=-9.68),
        )
    return HardwareEvaluation(status="FAILED", error="unknown design")


class FakeOpenRoad:
    def run(self, job_dir, candidate, top_module):
        if candidate is None:
            return PhysicalDesignResult(status="SKIPPED", error="no candidate")
        return PhysicalDesignResult(
            status="COMPLETED",
            metrics={"utilization": 0.35, "wirelength": 12000},
        )


def _wait_for(client, job_id, timeout=30):
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        resp = client.get(f"/api/job/{job_id}/status")
        status = resp.json()["status"]
        if status in {"COMPLETED", "FAILED"}:
            return status, resp.json()
        time.sleep(0.2)
    raise TimeoutError("job did not finish")


@pytest.fixture()
def api(tmp_path, monkeypatch):
    from dataclasses import replace

    # Point every JobStore() instance (upload / jobs / results / manager) at
    # the same temp root so the whole pipeline shares one store.
    import app.api.upload as upload_mod
    import app.storage.store as store_mod

    shared = replace(settings, job_root=tmp_path)
    monkeypatch.setattr(store_mod, "settings", shared)
    monkeypatch.setattr(upload_mod, "settings", shared)

    store = JobStore(root=tmp_path)
    engine = SearchEngine(store, evaluator=fake_evaluator)

    from app.services import job_manager as jm

    fake_manager = jm.JobManager(store=store, search_engine=engine, openroad=FakeOpenRoad())
    monkeypatch.setattr("app.api.jobs.default_job_manager", lambda: fake_manager)
    monkeypatch.setattr("app.services.job_manager.evaluate_rtl", fake_evaluator)
    return TestClient(app)


def _upload(client, rtl_name="deep_chain_original.v"):
    content = (REPO / "rtl" / rtl_name).read_bytes()
    return client.post(
        "/api/upload",
        files={"file": (rtl_name, content, "text/plain")},
    )


def test_upload_valid(api):
    r = _upload(api)
    assert r.status_code == 201
    body = r.json()
    assert body["job_id"].startswith("job_")
    assert body["status"] == "uploaded"
    assert body["top_module_detected"] == "deep_chain_original"
    assert body["size_bytes"] > 0


def test_upload_empty(api):
    r = api.post("/api/upload", files={"file": ("empty.v", b"", "text/plain")})
    assert r.status_code == 400


def test_upload_bad_extension(api):
    r = api.post("/api/upload", files={"file": ("evil.exe", b"x" * 10, "application/octet-stream")})
    assert r.status_code == 400


def test_upload_oversized(api, monkeypatch):
    from dataclasses import replace

    import app.api.upload as upload_mod

    small = replace(upload_mod.settings, max_upload_mb=0)
    monkeypatch.setattr(upload_mod, "settings", small)
    r = api.post("/api/upload", files={"file": ("big.v", b"x" * 2048, "text/plain")})
    assert r.status_code == 413


def test_optimize_unknown_job(api):
    r = api.post("/api/optimize", json={"job_id": "job_999"})
    assert r.status_code == 404


def test_optimize_flow_end_to_end(api):
    r = _upload(api)
    job_id = r.json()["job_id"]

    r = api.post("/api/optimize", json={"job_id": job_id})
    assert r.status_code == 200
    assert r.json()["top_module"] == "deep_chain_original"

    status, body = _wait_for(api, job_id)
    assert status == "COMPLETED", body

    # progress data present
    assert body["progress"]["candidates_evaluated"] >= 1

    # results
    res = api.get(f"/api/job/{job_id}/results")
    result = res.json()
    assert result["status"] == "COMPLETED"
    assert result["original"]["metrics"]["area"] == 4076.4096
    assert result["best_candidate"]["area"] == 5391.4
    assert result["best_candidate"]["timing_met"] is True
    assert result["physical_design"]["status"] == "COMPLETED"
    assert result["physical_design"]["metrics"]["utilization"] == 0.35
    assert len(result["candidates"]) >= 1
    assert len(result["pareto"]) >= 1

    # candidates history
    cands = api.get(f"/api/job/{job_id}/candidates").json()
    assert len(cands) == len(result["candidates"])

    # pareto
    pareto = api.get(f"/api/job/{job_id}/pareto").json()["pareto"]
    assert all("area" in p and "wns" in p for p in pareto)

    # optimized RTL download
    dl = api.get(f"/api/job/{job_id}/optimized-rtl")
    assert dl.status_code == 200
    assert "module" in dl.text
    assert "deep_chain_pipelined" in dl.text

    # reports listing
    reports = api.get(f"/api/job/{job_id}/reports").json()
    assert isinstance(reports["count"], int)
    assert "files" in reports


def test_optimize_respects_max_candidates(api):
    r = _upload(api)
    job_id = r.json()["job_id"]

    r = api.post("/api/optimize", json={"job_id": job_id, "max_candidates": 2})
    assert r.status_code == 200

    status, body = _wait_for(api, job_id)
    assert status == "COMPLETED", body

    res = api.get(f"/api/job/{job_id}/results").json()
    assert res["optimization"]["candidates_generated"] <= 2
    assert 1 <= res["optimization"]["candidates_generated"]


def test_optimized_rtl_before_completion(api):
    r = _upload(api)
    job_id = r.json()["job_id"]
    dl = api.get(f"/api/job/{job_id}/optimized-rtl")
    assert dl.status_code == 409


def test_status_unknown_job(api):
    r = api.get("/api/job/nope/status")
    assert r.status_code == 404
