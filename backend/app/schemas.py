"""API request/response schemas (the HTTP contract)."""

from __future__ import annotations

from typing import Any, Optional

from pydantic import BaseModel, Field


class UploadResponse(BaseModel):
    job_id: str
    filename: str
    status: str = "uploaded"
    size_bytes: int
    top_module_detected: Optional[str] = None
    message: Optional[str] = None


class OptimizeRequest(BaseModel):
    job_id: str
    top_module: Optional[str] = None
    objective: Optional[str] = None  # optional per-job override
    max_candidates: Optional[int] = None  # optional per-job budget override


class OptimizeResponse(BaseModel):
    job_id: str
    status: str = "STARTED"
    top_module: str
    message: str = ""


class JobStatusResponse(BaseModel):
    job_id: str
    status: str
    top_module: Optional[str] = None
    progress: dict[str, Any] = Field(default_factory=dict)
    best: dict[str, Any] = Field(default_factory=dict)
    message: Optional[str] = None


class CandidateSummary(BaseModel):
    candidate_id: str
    parent_id: Optional[str]
    generation: int
    transformation: str
    functional_status: str
    evaluation_status: str
    metrics: Optional[dict[str, Any]] = None
    error: Optional[str] = None


class SystemCheck(BaseModel):
    execution_mode: str
    wsl_available: bool
    wsl_distro: Optional[str] = None
    yosys_available: bool
    opensta_available: bool
    iverilog_available: bool
    openroad_available: bool
    lib_path: str
    lib_found: bool
    lib_error: Optional[str] = None
    message: str
