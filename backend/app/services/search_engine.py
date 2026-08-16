"""Finite search / design-space exploration loop.

Pipelined flow for every job:

    Original
       ↓
    Generate candidates (per generation)
       ↓
    Functional validation
       ↓
    PPA evaluation (existing Yosys/OpenSTA flow)
       ↓
    Scoring
       ↓
    Track best-feasible candidate
       ↓
    Next generation / stop

Stops cleanly when any of the configurable budgets is exhausted:
``max_candidates``, ``max_generations``, ``max_runtime_seconds``.
"""

from __future__ import annotations

import time
from dataclasses import dataclass, field
from datetime import datetime, timezone
from pathlib import Path
from typing import Callable, Optional

from ..config import settings
from ..models import CandidateRecord, HardwareEvaluation, ProgressInfo
from ..storage.store import JobStore
from .candidate_generator import CandidateGenerator, GeneratedCandidate, default_candidate_generator
from .functional_validator import FunctionalValidation, validate_candidate
from .scorer import Scorer

Evaluator = Callable[[Path, str, Path, str], HardwareEvaluation]
Validator = Callable[..., FunctionalValidation]


@dataclass
class SearchOutcome:
    best_candidate: Optional[CandidateRecord] = None
    candidates: list[CandidateRecord] = field(default_factory=list)
    stats: dict = field(default_factory=dict)


class SearchEngine:
    def __init__(
        self,
        store: JobStore,
        generator: CandidateGenerator | None = None,
        evaluator: Evaluator | None = None,
        validator: Validator | None = None,
        objective: str | None = None,
    ) -> None:
        self.store = store
        self.generator = generator or default_candidate_generator()
        self.evaluator = evaluator
        self.validator = validator or validate_candidate
        self.scorer = Scorer(objective)

    def _get_evaluator(self) -> Evaluator:
        """Return the evaluator, defaulting to the hardware runner."""
        if self.evaluator is not None:
            return self.evaluator
        from .hardware_runner import evaluate_rtl

        return evaluate_rtl

    # ------------------------------------------------------------------ helpers

    @staticmethod
    def _now() -> str:
        return datetime.now(timezone.utc).isoformat()

    def _next_candidate_id(self, job_id: str) -> str:
        existing = self.store.list_candidates(job_id)
        index = 1
        while any(c.get("candidate_id") == f"candidate_{index:03d}" for c in existing):
            index += 1
        return f"candidate_{index:03d}"

    def _save_progress(self, job_id: str, progress: ProgressInfo, status: str, **kwargs) -> None:
        progress.status = status
        for k, v in kwargs.items():
            setattr(progress, k, v)
        self.store.save_progress(job_id, progress)

    def _write_candidate_rtl(self, job_id: str, candidate_id: str, rtl_text: str) -> Path:
        path = self.store.job_dir(job_id) / "candidates" / candidate_id / "candidate.v"
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(rtl_text, encoding="utf-8")
        return path

    # ------------------------------------------------------------------ main loop

    def search(
        self,
        job_id: str,
        original_rtl_path: Path,
        original_top_module: str,
        top_module: str,
        max_candidates: int | None = None,
        max_generations: int | None = None,
        max_runtime_seconds: int | None = None,
    ) -> SearchOutcome:
        max_candidates = max_candidates or settings.max_candidates
        max_generations = max_generations or settings.max_generations
        max_runtime_seconds = max_runtime_seconds or settings.max_runtime_seconds

        original_text = original_rtl_path.read_text(encoding="utf-8", errors="replace")
        job_dir = self.store.job_dir(job_id)
        progress = self.store.load_progress(job_id)

        start = time.monotonic()

        def budget_left() -> int:
            return max_candidates - len(outcome.candidates)

        def time_up() -> bool:
            return (time.monotonic() - start) >= max_runtime_seconds

        outcome = SearchOutcome()
        generation = 1
        seen_hashes: set[str] = set()

        while generation <= max_generations:
            if budget_left() <= 0:
                outcome.stats["stopped_reason"] = "max_candidates"
                break
            if time_up():
                outcome.stats["stopped_reason"] = "max_runtime"
                break

            # phase 1: benchmark candidates from rtl_optimized/;
            # later phases: mutation/plugin candidates only
            phase = "benchmark" if generation == 1 else "mutate"

            self._save_progress(
                job_id, progress, "GENERATING_CANDIDATES",
                detail=f"generation {generation}/{max_generations} ({phase})",
            )
            context = {
                "generation": generation,
                "phase": phase,
                "best_so_far": outcome.best_candidate,
                "history": outcome.candidates,
            }
            generated = self.generator.generate(
                original_text,
                original_top_module,
                budget_left(),
                context,
            )
            # never regenerate a candidate that already exists in this job
            generated = [gc for gc in generated if gc.content_hash not in seen_hashes]
            if not generated:
                break

            gen_processed = 0
            parent_id = (
                outcome.best_candidate.candidate_id
                if outcome.best_candidate is not None
                else "candidate_000"
            )
            for gc in generated:
                if budget_left() <= 0:
                    outcome.stats["stopped_reason"] = "max_candidates"
                    break
                if time_up():
                    outcome.stats["stopped_reason"] = "max_runtime"
                    break
                seen_hashes.add(gc.content_hash)

                candidate = self._process_candidate(
                    job_id, job_dir, original_rtl_path, top_module, gc, generation, progress, parent_id
                )
                outcome.candidates.append(candidate)
                progress.candidates_generated = len(outcome.candidates)
                gen_processed += 1

            # keep a running best so later generations see the current winner
            outcome.best_candidate = self.scorer.select_best(outcome.candidates)

            generation += 1
            if gen_processed == 0:
                break

        outcome.stats.setdefault("stopped_reason", "generations_exhausted" if generation > max_generations else "no_more_candidates")
        outcome.stats["generations_used"] = generation - 1
        outcome.stats["runtime_seconds"] = round(time.monotonic() - start, 3)

        # final selection
        self._save_progress(job_id, progress, "SELECTING_BEST", detail="ranking candidates")
        best = self.scorer.select_best(outcome.candidates)
        outcome.best_candidate = best
        if best is not None:
            progress.best_area = best.metrics.area if best.metrics else None
            progress.best_wns = best.metrics.wns if best.metrics else None
            progress.current_candidate = best.candidate_id
            self._save_progress(job_id, progress, "SELECTING_BEST")

        outcome.stats["best_candidate_id"] = best.candidate_id if best else None
        return outcome

    # ------------------------------------------------------------------ per candidate

    def _process_candidate(
        self,
        job_id: str,
        job_dir: Path,
        original_rtl_path: Path,
        top_module: str,
        gc: GeneratedCandidate,
        generation: int,
        progress: ProgressInfo,
        parent_id: str,
    ) -> CandidateRecord:
        candidate_id = self._next_candidate_id(job_id)
        rtl_path = self._write_candidate_rtl(job_id, candidate_id, gc.rtl_text)
        rel_rtl = rtl_path.relative_to(job_dir).as_posix()

        candidate = CandidateRecord(
            candidate_id=candidate_id,
            parent_id=parent_id,
            generation=generation,
            transformation=gc.transformation,
            rtl_path=rel_rtl,
            created_at=self._now(),
        )
        candidate.functional_status = "PENDING"
        candidate.evaluation_status = "PENDING"
        self.store.append_candidate(job_id, candidate)
        progress.current_candidate = candidate_id
        self._save_progress(job_id, progress, "FUNCTIONAL_VALIDATION")

        # ---- functional validation
        try:
            validation = self.validator(
                original_rtl=original_rtl_path,
                candidate_rtl=rtl_path,
                original_top_module=top_module,
                candidate_top_module=gc.top_module,
            )
        except Exception as exc:  # a validator bug must not kill the job
            validation = FunctionalValidation(
                status="FAIL",
                mode="structural",
                message=f"Validator raised: {exc}",
            )

        if validation.status == "PASS" or validation.status == "NOT_RUN":
            candidate.functional_status = "PASS" if validation.status == "PASS" else "NOT_RUN"
        else:
            candidate.functional_status = "REJECTED_FUNCTIONAL"
            candidate.evaluation_status = "SKIPPED"
            candidate.error = validation.message
            self.store.append_candidate(job_id, candidate)
            progress.candidates_validated += 1
            return candidate

        progress.candidates_validated += 1
        self._save_progress(job_id, progress, "EVALUATING_CANDIDATES")

        # ---- PPA evaluation
        evaluator = self._get_evaluator()
        try:
            evaluation = evaluator(rtl_path, gc.top_module, job_dir, candidate_id)
        except Exception as exc:
            evaluation = HardwareEvaluation(status="FAILED", error=f"Evaluator raised: {exc}")

        candidate.evaluated_at = self._now()
        candidate.metrics = evaluation.metrics
        candidate.worst_path = evaluation.worst_path
        if evaluation.status == "COMPLETED":
            candidate.evaluation_status = "COMPLETED"
        elif evaluation.status == "TIMEOUT":
            candidate.evaluation_status = "TIMEOUT"
        else:
            candidate.evaluation_status = "FAILED"
            candidate.error = evaluation.error or (
                evaluation.stderr[:800] if evaluation.stderr else "evaluation failed"
            )
        self.store.append_candidate(job_id, candidate)
        progress.candidates_evaluated += 1
        if evaluation.metrics:
            if progress.best_area is None or (
                candidate.timing_met and evaluation.metrics.area is not None
                and evaluation.metrics.area < progress.best_area
                and (candidate.wns or 0) >= 0
            ):
                progress.best_area = evaluation.metrics.area
                progress.best_wns = evaluation.metrics.wns
        self._save_progress(job_id, progress, "EVALUATING_CANDIDATES")
        return candidate
