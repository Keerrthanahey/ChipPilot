"""Search-engine (DSE loop) tests with a fake hardware evaluator.

The evaluator is the only hardware-facing dependency; injecting a fake lets us
exercise validation, evaluation, scoring, budgets and best-candidate selection
without the EDA tools.
"""

import sys
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(REPO / "backend"))

import pytest  # noqa: E402

from app.models import HardwareEvaluation, PPAMetrics  # noqa: E402
from app.services.functional_validator import validate_candidate  # noqa: E402
from app.services.search_engine import SearchEngine  # noqa: E402
from app.storage.store import JobStore  # noqa: E402


@pytest.fixture()
def job(tmp_path):
    store = JobStore(root=tmp_path)
    job_id = store.create_job_id()
    store.create_job(job_id, "deep_chain_original.v")
    src = (REPO / "rtl" / "deep_chain_original.v").read_bytes()
    (store.job_dir(job_id) / "original" / "design.v").write_bytes(src)
    return store, job_id


def fake_evaluator_factory(mapping: dict, fail_ids: set | None = None):
    calls = []

    def evaluator(rtl_path, top_module, job_dir, candidate_id):
        calls.append((candidate_id, top_module))
        if fail_ids and candidate_id in fail_ids:
            return HardwareEvaluation(status="FAILED", error="synthetic STA failure")
        if top_module in mapping:
            m = mapping[top_module]
            return HardwareEvaluation(
                status="COMPLETED",
                metrics=PPAMetrics(area=m[0], wns=m[1], timing_met=m[1] >= 0, tns=0.0),
            )
        return HardwareEvaluation(status="FAILED", error=f"no mapping for {top_module}")

    return evaluator, calls


METRICS = {
    "deep_chain_pipelined": (5391.4, 3.869),
    "deep_chain_3stage": (8579.0, 3.331),
    "deep_chain_area_opt": (9850.0, 3.255),
    "deep_chain_original_pipelined_2": (5600.0, 2.0),
    "deep_chain_original_pipelined_3": (6500.0, 5.0),
}


def test_search_selects_lowest_area_feasible(job):
    store, job_id = job
    evaluator, calls = fake_evaluator_factory(METRICS)
    engine = SearchEngine(store, evaluator=evaluator)
    original = store.job_dir(job_id) / "original" / "design.v"
    outcome = engine.search(job_id, original, "deep_chain_original", "deep_chain_original")

    # 3 benchmark candidates + 2 pipeline mutations = 5
    assert len(outcome.candidates) == 5
    # best candidate has lowest area among feasible (pipelined: area=5391.4)
    assert outcome.best_candidate is not None
    assert outcome.best_candidate.metrics.area == 5391.4
    assert outcome.best_candidate.metrics.wns == 3.869
    assert all(c.evaluation_status == "COMPLETED" for c in outcome.candidates)
    assert all(c.functional_status == "PASS" for c in outcome.candidates)

    # stored history is complete
    history = store.list_candidates(job_id)
    assert len(history) == 5
    assert all("candidate_id" in h for h in history)


def test_search_rejects_functionally_invalid(job):
    store, job_id = job
    evaluator, calls = fake_evaluator_factory(METRICS)

    def failing_validator(**kwargs):
        from app.models import FunctionalValidation

        return FunctionalValidation(status="FAIL", mode="structural", message="synthetic reject")

    engine = SearchEngine(store, evaluator=evaluator, validator=failing_validator)
    original = store.job_dir(job_id) / "original" / "design.v"
    outcome = engine.search(job_id, original, "deep_chain_original", "deep_chain_original")

    assert all(c.functional_status == "REJECTED_FUNCTIONAL" for c in outcome.candidates)
    assert all(c.evaluation_status == "SKIPPED" for c in outcome.candidates)
    assert calls == []  # rejected candidates must never reach PPA evaluation
    assert outcome.best_candidate is None


def test_search_survives_evaluation_failure(job):
    store, job_id = job
    evaluator, calls = fake_evaluator_factory(METRICS, fail_ids={"candidate_002"})
    engine = SearchEngine(store, evaluator=evaluator)
    original = store.job_dir(job_id) / "original" / "design.v"
    outcome = engine.search(job_id, original, "deep_chain_original", "deep_chain_original")

    failed = [c for c in outcome.candidates if c.evaluation_status == "FAILED"]
    assert len(failed) >= 1
    # best selection ignores failed candidates and picks the best feasible
    assert outcome.best_candidate is not None
    assert outcome.best_candidate.evaluation_status == "COMPLETED"
    assert outcome.best_candidate.metrics is not None
    # pipelined (candidate_001) has lowest area among feasible
    assert outcome.best_candidate.candidate_id == "candidate_001"


def test_search_stops_at_candidate_budget(job):
    store, job_id = job
    evaluator, calls = fake_evaluator_factory(METRICS)
    engine = SearchEngine(store, evaluator=evaluator)
    original = store.job_dir(job_id) / "original" / "design.v"
    outcome = engine.search(job_id, original, "deep_chain_original", "deep_chain_original", max_candidates=2)

    assert len(outcome.candidates) == 2
    assert outcome.stats.get("stopped_reason") == "max_candidates"


def test_search_stops_at_generation_budget(job):
    store, job_id = job
    evaluator, calls = fake_evaluator_factory(METRICS)
    engine = SearchEngine(store, evaluator=evaluator)
    original = store.job_dir(job_id) / "original" / "design.v"
    outcome = engine.search(job_id, original, "deep_chain_original", "deep_chain_original", max_generations=1)

    # gen 1 yields benchmark candidates only (no mutations)
    transformations = {c.transformation for c in outcome.candidates}
    assert all(t.startswith("benchmark:") for t in transformations)
    assert len(transformations) >= 1
    assert outcome.best_candidate is not None


def test_search_candidate_history_tracks_parents(job):
    store, job_id = job
    evaluator, calls = fake_evaluator_factory(METRICS)
    engine = SearchEngine(store, evaluator=evaluator)
    original = store.job_dir(job_id) / "original" / "design.v"
    outcome = engine.search(job_id, original, "deep_chain_original", "deep_chain_original")

    by_id = {c.candidate_id: c for c in outcome.candidates}
    # first candidate's parent is candidate_000 (the original)
    assert by_id["candidate_001"].parent_id == "candidate_000"
    # generation 1 candidates are all benchmarks
    gen1 = [c for c in outcome.candidates if c.generation == 1]
    assert len(gen1) >= 1
    # generation 2 candidates (mutations) should reference a gen 1 parent
    gen2 = [c for c in outcome.candidates if c.generation == 2]
    if gen2:
        assert gen2[0].parent_id is not None
