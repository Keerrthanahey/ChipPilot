"""Tests for the transparent scoring / best-candidate selection."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent.parent / "backend"))

from app.models import CandidateRecord, PPAMetrics  # noqa: E402
from app.services.scorer import Scorer  # noqa: E402


def _cand(cid: str, area, wns) -> CandidateRecord:
    return CandidateRecord(
        candidate_id=cid,
        metrics=PPAMetrics(
            area=area,
            wns=wns,
            timing_met=(wns is not None and wns >= 0),
        ),
    )


def test_feasibility():
    scorer = Scorer()
    assert scorer.is_feasible(_cand("a", 9000, 0.2))
    assert scorer.is_feasible(_cand("b", 7000, -0.5)) is False
    assert scorer.is_feasible(_cand("c", 8000, None)) is False


def test_select_best_min_area_among_feasible():
    scorer = Scorer()
    cands = [
        _cand("A", 7000, -0.5),  # fails timing
        _cand("B", 9000, 0.2),   # feasible
        _cand("C", 8000, 0.1),   # feasible, lowest area
    ]
    best = scorer.select_best(cands)
    assert best.candidate_id == "C"


def test_select_best_none_if_no_feasible():
    scorer = Scorer()
    cands = [_cand("A", 7000, -0.5)]
    assert scorer.select_best(cands) is None


def test_ranking_order():
    scorer = Scorer()
    cands = [_cand("A", 9000, 0.2), _cand("B", 8000, 0.1), _cand("C", 7000, -0.5)]
    ranked = scorer.ranking(cands)
    assert [c.candidate_id for c in ranked] == ["B", "A"]


def test_objective_min_delay():
    scorer = Scorer(objective="minimize_delay")
    a = CandidateRecord(candidate_id="A", metrics=PPAMetrics(area=5000, wns=0.5, timing_met=True, critical_path=1.5))
    b = CandidateRecord(candidate_id="B", metrics=PPAMetrics(area=9000, wns=0.5, timing_met=True, critical_path=1.0))
    assert scorer.select_best([a, b]).candidate_id == "B"
