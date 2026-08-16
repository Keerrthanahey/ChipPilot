"""Scoring / ranking of candidates.

First version is deliberately simple and transparent:

    Objective (configurable, default "minimize_area"):

        1. timing feasibility:  WNS >= 0  (i.e. timing_met == True)
        2. among feasible candidates, lower area is better.

The module is the single place where "best" is decided, so the AI team can
swap in a richer DSE strategy later without touching the rest of the backend.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Optional

from ..config import settings
from ..models import CandidateRecord


@dataclass
class ScoreResult:
    candidate_id: str
    feasible: bool
    score: Optional[float]  # higher is better; None for infeasible/unscored


class Scorer:
    def __init__(self, objective: str | None = None) -> None:
        self.objective = objective or settings.objective

    def is_feasible(self, candidate: CandidateRecord) -> bool:
        if candidate.metrics is None:
            return False
        if candidate.metrics.timing_met is False:
            return False
        wns = candidate.metrics.wns
        if wns is None:
            return False
        return wns >= 0

    def score(self, candidate: CandidateRecord) -> ScoreResult:
        feasible = self.is_feasible(candidate)
        score: Optional[float] = None
        if feasible:
            area = candidate.metrics.area
            if self.objective == "minimize_delay":
                delay = candidate.metrics.critical_path
                score = -delay if delay is not None else None
            elif self.objective == "balanced":
                area = candidate.metrics.area
                delay = candidate.metrics.critical_path
                if area is not None and delay is not None:
                    score = -(area * delay)
            else:  # minimize_area
                score = -area if area is not None else None
        return ScoreResult(candidate_id=candidate.candidate_id, feasible=feasible, score=score)

    def select_best(self, candidates: list[CandidateRecord]) -> Optional[CandidateRecord]:
        """Pick the highest-scoring feasible candidate (None if none feasible)."""
        best: Optional[CandidateRecord] = None
        best_score: Optional[float] = None
        for cand in candidates:
            res = self.score(cand)
            if not res.feasible or res.score is None:
                continue
            if best_score is None or res.score > best_score:
                best = cand
                best_score = res.score
        return best

    def ranking(self, candidates: list[CandidateRecord]) -> list[CandidateRecord]:
        scored = []
        for cand in candidates:
            res = self.score(cand)
            if res.score is None:
                continue
            scored.append((res.score, cand))
        scored.sort(key=lambda t: t[0], reverse=True)
        return [c for _, c in scored]
