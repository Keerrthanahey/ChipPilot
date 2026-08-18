"""POST /optimize and GET /job/{job_id}/status."""

from __future__ import annotations

from fastapi import APIRouter, HTTPException

from ..schemas import JobStatusResponse, OptimizeRequest, OptimizeResponse
from ..services.job_manager import default_job_manager
from ..storage.store import JobStore

router = APIRouter()


@router.post("/optimize", response_model=OptimizeResponse)
async def optimize(req: OptimizeRequest) -> OptimizeResponse:
    store = JobStore()
    if not store.job_exists(req.job_id):
        raise HTTPException(status_code=404, detail=f"Unknown job: {req.job_id}")

    manager = default_job_manager()
    try:
        top_module = manager.start_optimization(
            req.job_id,
            req.top_module,
            max_candidates=req.max_candidates,
            objective=req.objective,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc

    return OptimizeResponse(
        job_id=req.job_id,
        status="STARTED",
        top_module=top_module,
        message="Optimization pipeline started in the background.",
    )


@router.get("/job/{job_id}/status", response_model=JobStatusResponse)
async def job_status(job_id: str) -> JobStatusResponse:
    store = JobStore()
    if not store.job_exists(job_id):
        raise HTTPException(status_code=404, detail=f"Unknown job: {job_id}")

    meta = store.load_metadata(job_id)
    progress = store.load_progress(job_id)
    best = {}
    if progress.best_area is not None:
        best = {"area": progress.best_area, "wns": progress.best_wns}
    return JobStatusResponse(
        job_id=job_id,
        status=meta.get("status", "UNKNOWN"),
        top_module=meta.get("top_module"),
        progress=progress.model_dump(),
        best=best,
        message=meta.get("error") or progress.detail,
    )
