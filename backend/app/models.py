"""Domain models shared across the whole backend.

These Pydantic models define the single data contract used by the frontend,
the API, the DSE/search engine and the hardware evaluation layer.
"""

from __future__ import annotations

from typing import Any, Optional

from pydantic import BaseModel, Field


class PPAMetrics(BaseModel):
    """PPA numbers extracted from the Yosys/OpenSTA reports.

    Every field is optional: the schema is intentionally extensible and only
    values genuinely present in the hardware reports are filled in.
    """

    area: Optional[float] = None
    cells: Optional[int] = None
    combinational_cells: Optional[int] = None
    sequential_cells: Optional[int] = None
    sequential_area: Optional[float] = None
    sequential_area_percent: Optional[float] = None
    wns: Optional[float] = None
    tns: Optional[float] = None
    worst_slack: Optional[float] = None
    critical_path: Optional[float] = None  # worst-path arrival delay (ns)
    timing_met: Optional[bool] = None

    def as_flat_dict(self) -> dict[str, Any]:
        out: dict[str, Any] = {}
        for k, v in self.model_dump().items():
            if v is not None:
                out[k] = v
        return out


class WorstPath(BaseModel):
    startpoint: Optional[str] = None
    endpoint: Optional[str] = None
    arrival_time: Optional[float] = None
    required_time: Optional[float] = None
    delay: Optional[float] = None
    slack: Optional[float] = None


class HardwareEvaluation(BaseModel):
    """Result of running the existing Yosys/OpenSTA evaluation flow."""

    status: str = "FAILED"  # COMPLETED | FAILED | TIMEOUT | TOOLS_MISSING
    stdout: str = ""
    stderr: str = ""
    return_code: Optional[int] = None
    elapsed_seconds: Optional[float] = None
    metrics: Optional[PPAMetrics] = None
    worst_path: Optional[WorstPath] = None
    reports: dict[str, str] = Field(default_factory=dict)  # kind -> path
    error: Optional[str] = None


class FunctionalValidation(BaseModel):
    status: str = "PASS"  # PASS | FAIL | ERROR | NOT_RUN
    mode: str = "structural"
    stdout: str = ""
    stderr: str = ""
    return_code: Optional[int] = None
    message: Optional[str] = None


class CandidateRecord(BaseModel):
    candidate_id: str
    parent_id: Optional[str] = None
    generation: int = 1
    transformation: str = "unknown"
    rtl_path: str = ""  # relative to the job workspace
    functional_status: str = "PENDING"  # PENDING | PASS | FAIL | REJECTED_FUNCTIONAL
    evaluation_status: str = "PENDING"  # PENDING | RUNNING | COMPLETED | FAILED | SKIPPED | TIMEOUT
    metrics: Optional[PPAMetrics] = None
    worst_path: Optional[WorstPath] = None
    error: Optional[str] = None
    created_at: str = ""
    evaluated_at: Optional[str] = None

    @property
    def timing_met(self) -> Optional[bool]:
        return self.metrics.timing_met if self.metrics else None

    @property
    def area(self) -> Optional[float]:
        return self.metrics.area if self.metrics else None

    @property
    def wns(self) -> Optional[float]:
        return self.metrics.wns if self.metrics else None


class PhysicalDesignResult(BaseModel):
    status: str = "SKIPPED"  # COMPLETED | FAILED | SKIPPED | TIMEOUT
    metrics: dict[str, Any] = Field(default_factory=dict)
    artifacts: dict[str, str] = Field(default_factory=dict)
    stdout: str = ""
    stderr: str = ""
    error: Optional[str] = None


class ProgressInfo(BaseModel):
    status: str = "UPLOADED"
    candidates_generated: int = 0
    candidates_validated: int = 0
    candidates_evaluated: int = 0
    candidates_total: int = 0
    current_candidate: Optional[str] = None
    best_area: Optional[float] = None
    best_wns: Optional[float] = None
    detail: Optional[str] = None


class FinalResult(BaseModel):
    job_id: str
    status: str = "COMPLETED"
    original: dict[str, Any] = Field(default_factory=dict)
    optimization: dict[str, Any] = Field(default_factory=dict)
    candidates: list[CandidateRecord] = Field(default_factory=list)
    best_candidate: Optional[dict[str, Any]] = None
    improvement: dict[str, Any] = Field(default_factory=dict)
    pareto: list[dict[str, Any]] = Field(default_factory=list)
    physical_design: Optional[PhysicalDesignResult] = None
    no_feasible_candidate: bool = False
    message: Optional[str] = None
