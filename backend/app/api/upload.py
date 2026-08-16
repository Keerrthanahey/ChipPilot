"""POST /upload — accept a Verilog RTL file and create an isolated job."""

from __future__ import annotations

from pathlib import Path

from fastapi import APIRouter, HTTPException, UploadFile

from ..config import settings
from ..schemas import UploadResponse
from ..services.rtl_utils import detect_top_module
from ..storage.store import JobStore

router = APIRouter()


def _safe_filename(name: str) -> str:
    """Keep only a safe basename for storage."""
    base = Path(name).name.replace("\\", "/").split("/")[-1]
    return base or "design.v"


def _validate_upload(filename: str, content: bytes) -> None:
    suffix = Path(filename).suffix.lower()
    if settings.allowed_extensions and suffix not in settings.allowed_extensions:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type '{suffix or '(none)'}'. Allowed: {', '.join(settings.allowed_extensions)}",
        )
    if not content.strip():
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    if len(content) > settings.max_upload_bytes:
        raise HTTPException(
            status_code=413,
            detail=f"File exceeds the {settings.max_upload_mb} MB upload limit.",
        )


@router.post("/upload", response_model=UploadResponse, status_code=201)
async def upload(file: UploadFile) -> UploadResponse:
    store = JobStore()
    filename = _safe_filename(file.filename or "design.v")
    content = await file.read()

    try:
        _validate_upload(filename, content)
    except HTTPException:
        raise

    job_id = store.create_job_id()
    jdir = store.create_job(job_id, filename)

    # safe path handling: destination is fully controlled by the backend
    dest = jdir / "original" / "design.v"
    dest.write_bytes(content)

    # optional automatic top-module detection (informational)
    top = None
    try:
        top = detect_top_module(content.decode("utf-8", errors="replace"))
    except Exception:
        top = None

    store.update_metadata(job_id, top_module=top)

    return UploadResponse(
        job_id=job_id,
        filename=filename,
        status="uploaded",
        size_bytes=len(content),
        top_module_detected=top,
        message=(
            f"Job {job_id} created. Detected top module: {top}."
            if top
            else f"Job {job_id} created. Top module could not be auto-detected; provide it at /optimize."
        ),
    )
