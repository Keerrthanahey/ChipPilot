"""GET endpoints for job results, candidates, reports and RTL download."""

from __future__ import annotations

import json
import zipfile
from pathlib import Path

from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse, JSONResponse, StreamingResponse

from ..storage.store import JobStore

router = APIRouter()


def _get_store() -> JobStore:
    return JobStore()


def _require_job(store: JobStore, job_id: str) -> None:
    if not store.job_exists(job_id):
        raise HTTPException(status_code=404, detail=f"Unknown job: {job_id}")


@router.get("/job/{job_id}/results")
async def job_results(job_id: str) -> JSONResponse:
    store = _get_store()
    _require_job(store, job_id)
    result = store.load_final_result(job_id)
    if result is None:
        return JSONResponse(
            status_code=202,
            content={"job_id": job_id, "status": "IN_PROGRESS",
                     "message": "Final result is not ready yet. Poll /job/{id}/status."},
        )
    return JSONResponse(content=result)


@router.get("/job/{job_id}/candidates")
async def job_candidates(job_id: str) -> JSONResponse:
    store = _get_store()
    _require_job(store, job_id)
    return JSONResponse(content=store.list_candidates(job_id))


@router.get("/job/{job_id}/pareto")
async def job_pareto(job_id: str) -> JSONResponse:
    store = _get_store()
    _require_job(store, job_id)
    result = store.load_final_result(job_id)
    if result is None:
        return JSONResponse(content={"job_id": job_id, "pareto": []})
    return JSONResponse(content={"job_id": job_id, "pareto": result.get("pareto", [])})


@router.get("/job/{job_id}/optimized-rtl")
async def job_optimized_rtl(job_id: str) -> FileResponse:
    """Download the RTL of the selected best feasible candidate only."""
    store = _get_store()
    _require_job(store, job_id)
    result = store.load_final_result(job_id)
    if result is None:
        raise HTTPException(status_code=409, detail="Optimization has not completed yet.")
    best = result.get("best_candidate")
    if not best or not best.get("rtl_path"):
        raise HTTPException(status_code=409, detail="No timing-feasible candidate was found; nothing to download.")
    rtl_path = store.job_dir(job_id) / best["rtl_path"]
    if not rtl_path.exists():
        raise HTTPException(status_code=404, detail="Optimized RTL file is missing.")
    return FileResponse(
        rtl_path,
        media_type="text/plain",
        filename=f"{best['id']}_optimized.v",
    )


@router.get("/job/{job_id}/reports")
async def job_reports(job_id: str, download: bool = False):
    store = _get_store()
    _require_job(store, job_id)
    files = store.list_report_files(job_id)

    if download:
        zip_path = store.job_dir(job_id) / "results" / "reports.zip"
        with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
            for rel in files:
                zf.write(store.job_dir(job_id) / rel, arcname=f"{job_id}/{rel}")
        return FileResponse(zip_path, media_type="application/zip", filename=f"{job_id}_reports.zip")

    return JSONResponse(content={"job_id": job_id, "count": len(files), "files": files})


@router.get("/job/{job_id}/raw")
async def job_raw(job_id: str, path: str):
    """Read a raw report/log file inside the job workspace (read-only, safe)."""
    store = _get_store()
    _require_job(store, job_id)
    base = store.job_dir(job_id).resolve()
    target = (base / path).resolve()
    if not str(target).startswith(str(base)):
        raise HTTPException(status_code=400, detail="Path escapes the job workspace.")
    if not target.is_file():
        raise HTTPException(status_code=404, detail=f"File not found: {path}")
    return FileResponse(target, media_type="text/plain")
