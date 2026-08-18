"""Optimization manager.

Controls the end-to-end workflow for a job and runs it in a background thread
so the API can return immediately and the frontend can poll progress:

    BASELINE_EVALUATION
        ↓
    GENERATING_CANDIDATES → FUNCTIONAL_VALIDATION → EVALUATING_CANDIDATES
        ↓
    SELECTING_BEST
        ↓
    PHYSICAL_DESIGN  (OpenROAD, only for the selected candidate)
        ↓
    COMPLETED | FAILED
"""

from __future__ import annotations

import threading
from pathlib import Path

from ..config import settings
from ..models import CandidateRecord, FinalResult, ProgressInfo
from ..storage.store import JobStore
from .execution import ToolNotFoundError
from .hardware_runner import evaluate_rtl
from .openroad_runner import OpenRoadRunner
from .search_engine import SearchEngine
from .rtl_utils import detect_top_module


class JobManager:
    def __init__(
        self,
        store: JobStore | None = None,
        search_engine: SearchEngine | None = None,
        openroad: OpenRoadRunner | None = None,
    ) -> None:
        self.store = store or JobStore()
        self.search_engine = search_engine  # created lazily with store by default
        self.openroad = openroad or OpenRoadRunner()
        self._threads: dict[str, threading.Thread] = {}

    # ------------------------------------------------------------------ public

    def start_optimization(
        self, job_id: str, top_module: str | None = None, max_candidates: int | None = None,
        objective: str | None = None,
    ) -> str:
        meta = self.store.load_metadata(job_id)
        if not meta:
            raise KeyError(f"Unknown job: {job_id}")
        if meta.get("status") in {"RUNNING", "BASELINE_EVALUATION", "GENERATING_CANDIDATES",
                                  "FUNCTIONAL_VALIDATION", "EVALUATING_CANDIDATES",
                                  "SELECTING_BEST", "PHYSICAL_DESIGN"}:
            raise ValueError(f"Job {job_id} is already running.")

        if top_module is None:
            top_module = meta.get("top_module") or detect_top_module(
                (self.store.job_dir(job_id) / "original" / "design.v").read_text(
                    encoding="utf-8", errors="replace"
                )
            )
        if not top_module:
            raise ValueError(
                "Top module could not be detected. Specify 'top_module' in the request or add a module declaration."
            )

        self.store.update_metadata(job_id, status="RUNNING", top_module=top_module)
        self.store.save_progress(job_id, ProgressInfo(status="BASELINE_EVALUATION"))
        self.store.update_metadata(job_id, status="BASELINE_EVALUATION")

        engine = self.search_engine or SearchEngine(self.store, objective=objective)
        thread = threading.Thread(
            target=self._run,
            args=(job_id, top_module, engine, max_candidates),
            name=f"chipilot-{job_id}",
            daemon=True,
        )
        self._threads[job_id] = thread
        thread.start()
        return top_module

    # ------------------------------------------------------------------ pipeline

    def _run(
        self, job_id: str, top_module: str, engine: SearchEngine, max_candidates: int | None = None
    ) -> None:
        job_dir = self.store.job_dir(job_id)
        original_rtl = job_dir / "original" / "design.v"
        progress = self.store.load_progress(job_id)
        try:
            # ---- baseline ---------------------------------------------------
            self.store.update_metadata(job_id, status="BASELINE_EVALUATION")
            self._save_progress(job_id, progress, "BASELINE_EVALUATION", detail=f"top={top_module}")
            baseline = evaluate_rtl(original_rtl, top_module, job_dir, "original")
            if baseline.status == "TOOLS_MISSING":
                self._fail(job_id, progress, f"Hardware tools unavailable: {baseline.error}")
                return
            if baseline.status != "COMPLETED" or baseline.metrics is None:
                reason = baseline.error or f"return code {baseline.return_code}: {baseline.stderr[:600]}"
                self._fail(job_id, progress, f"Baseline synthesis/timing evaluation failed: {reason}")
                return

            # ---- DSE ---------------------------------------------------------
            outcome = engine.search(
                job_id, original_rtl, top_module, top_module, max_candidates=max_candidates
            )

            # reload progress so the counters the search engine wrote are kept
            progress = self.store.load_progress(job_id)

            # ---- OpenROAD on the selected candidate only ----------------------
            self.store.update_metadata(job_id, status="PHYSICAL_DESIGN")
            self._save_progress(job_id, progress, "PHYSICAL_DESIGN", detail="running OpenROAD on best candidate")
            physical: dict | None = None
            if outcome.best_candidate is not None:
                pd = self.openroad.run(job_dir, outcome.best_candidate, top_module)
                physical = pd.model_dump()
            else:
                physical = {
                    "status": "SKIPPED",
                    "metrics": {},
                    "artifacts": {},
                    "stdout": "",
                    "stderr": "",
                    "error": "No timing-feasible candidate; physical design skipped.",
                }

            # ---- final result -----------------------------------------------
            result = self._build_final_result(
                job_id, top_module, baseline, outcome, physical
            )
            self.store.save_final_result(job_id, result)
            self.store.update_metadata(job_id, status="COMPLETED")
            self._save_progress(job_id, progress, "COMPLETED", detail="done")
        except Exception as exc:  # pragma: no cover - defensive
            self._fail(job_id, progress, f"Optimization crashed: {exc}")

    def _save_progress(self, job_id: str, progress: ProgressInfo, status: str, **kwargs) -> None:
        progress.status = status
        for k, v in kwargs.items():
            setattr(progress, k, v)
        self.store.save_progress(job_id, progress)

    def _fail(self, job_id: str, progress: ProgressInfo, message: str) -> None:
        progress.status = "FAILED"
        progress.detail = message
        self.store.save_progress(job_id, progress)
        self.store.update_metadata(job_id, status="FAILED", error=message)
        result = FinalResult(job_id=job_id, status="FAILED", message=message)
        self.store.save_final_result(job_id, result)

    # ------------------------------------------------------------------ result assembly

    def _build_final_result(self, job_id, top_module, baseline, outcome, physical) -> FinalResult:
        candidates = self.store.list_candidates(job_id)
        records = [CandidateRecord(**c) for c in candidates]

        original_metrics = baseline.metrics.as_flat_dict() if baseline.metrics else {}
        best = outcome.best_candidate

        improvement: dict = {}
        if best is not None and best.metrics is not None:
            orig_area = baseline.metrics.area
            best_area = best.metrics.area
            if orig_area and best_area:
                improvement["area_percent"] = round(
                    (best_area - orig_area) / orig_area * 100.0, 2
                )
            orig_wns = baseline.metrics.wns
            best_wns = best.metrics.wns
            if orig_wns is not None and best_wns is not None:
                improvement["wns_improvement"] = round(best_wns - orig_wns, 6)

        pareto = []
        for r in records:
            if r.metrics is None or r.metrics.wns is None:
                continue
            pareto.append(
                {
                    "candidate_id": r.candidate_id,
                    "transformation": r.transformation,
                    "area": r.metrics.area,
                    "delay": r.metrics.critical_path,
                    "wns": r.metrics.wns,
                    "timing_met": r.metrics.timing_met,
                }
            )

        best_dict = None
        if best is not None:
            best_dict = {
                "id": best.candidate_id,
                "parent_id": best.parent_id,
                "generation": best.generation,
                "transformation": best.transformation,
                "area": best.metrics.area if best.metrics else None,
                "wns": best.metrics.wns if best.metrics else None,
                "critical_path": best.metrics.critical_path if best.metrics else None,
                "timing_met": best.metrics.timing_met if best.metrics else None,
                "rtl_path": best.rtl_path,
            }

        validated = sum(1 for r in records if r.functional_status == "PASS")
        evaluated = sum(1 for r in records if r.evaluation_status == "COMPLETED")
        rejected = sum(1 for r in records if r.functional_status == "REJECTED_FUNCTIONAL")

        return FinalResult(
            job_id=job_id,
            status="COMPLETED",
            original={
                "rtl": "original/design.v",
                "top_module": top_module,
                "metrics": original_metrics,
            },
            optimization={
                "candidates_generated": len(records),
                "candidates_validated": validated,
                "candidates_rejected_functional": rejected,
                "candidates_evaluated": evaluated,
            },
            candidates=records,
            best_candidate=best_dict,
            improvement=improvement,
            pareto=pareto,
            physical_design=physical,
            no_feasible_candidate=best is None,
            message=(
                "No timing-feasible candidate found."
                if best is None
                else f"Best candidate: {best.candidate_id}"
            ),
        )


_default_manager: JobManager | None = None
_default_manager_lock = threading.Lock()


def default_job_manager() -> JobManager:
    """Return a process-wide singleton JobManager.

    Thread-safe: the lock ensures only one instance is created even under
    concurrent requests. All API endpoints share the same store and thread
    registry so the "already running" guard works correctly.
    """
    global _default_manager
    if _default_manager is None:
        with _default_manager_lock:
            if _default_manager is None:
                _default_manager = JobManager()
    return _default_manager
