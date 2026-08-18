"""Tests for candidate generation and structural functional validation."""

import sys
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(REPO / "backend"))

from app.services.candidate_generator import (  # noqa: E402
    BenchmarkCandidateGenerator,
    CandidateGenerator,
    PipelineMutationGenerator,
)
from app.services.functional_validator import _structural_check  # noqa: E402


def _read(name: str) -> str:
    return (REPO / "rtl" / name).read_text()


def test_benchmark_generation_deep_chain():
    text = _read("deep_chain_original.v")
    cands = BenchmarkCandidateGenerator().generate(text, "deep_chain_original", 20)
    names = [c.top_module for c in cands]
    assert "deep_chain_pipelined" in names
    # all generated candidates should be benchmark transformations
    assert all(c.transformation.startswith("benchmark:") for c in cands)
    assert len(cands) >= 1


def test_benchmark_generation_mac():
    text = _read("mac_original.v")
    cands = BenchmarkCandidateGenerator().generate(text, "mac_original", 20)
    assert any(c.top_module == "mac_pipelined" for c in cands)


def test_benchmark_no_match():
    text = _read("deep_chain_original.v")
    cands = BenchmarkCandidateGenerator().generate(text, "totally_different_design", 20)
    assert cands == []


def test_mutation_generation_deep_chain():
    text = _read("deep_chain_original.v")
    cands = PipelineMutationGenerator().generate(text, "deep_chain_original", 20)
    assert len(cands) == 2  # 2-stage and 3-stage
    two = next(c for c in cands if "2stage" in c.transformation)
    assert "stage1 <= (a + b) ^ c;" in two.rtl_text
    assert "y <= (((stage1) + d) ^ e) + f;" in two.rtl_text
    # generated RTL must re-parse with the same ports
    from app.services.rtl_utils import find_modules

    mods = find_modules(two.rtl_text)
    assert len(mods) == 1
    assert set(mods[0].ports) == {"clk", "a", "b", "c", "d", "e", "f", "y"}


def test_mutation_generation_skips_non_chain():
    # mac is not a linear chain -> no mutation candidates
    text = _read("mac_original.v")
    cands = PipelineMutationGenerator().generate(text, "mac_original", 20)
    assert cands == []


def test_facade_dedup_and_total():
    text = _read("deep_chain_original.v")
    cands = CandidateGenerator().generate(text, "deep_chain_original", 20)
    # 3 benchmark candidates (pipelined, 3stage, area_opt) + 2 mutations = 5
    assert len(cands) == 5
    assert len({c.content_hash for c in cands}) == len(cands)


def test_structural_check_pass():
    original = _read("deep_chain_original.v")
    cand = (REPO / "rtl_optimized" / "deep_chain_pipelined.v").read_text()
    ok, msg = _structural_check(original, cand, "deep_chain_original", "deep_chain_pipelined")
    assert ok is True, msg


def test_structural_check_fail_missing_port():
    original = _read("deep_chain_original.v")
    cand = """
    module deep_chain_broken (input clk, input [31:0] a, output reg [31:0] y);
      always @(posedge clk) y <= a;
    endmodule
    """
    ok, msg = _structural_check(original, cand, "deep_chain_original", "deep_chain_broken")
    assert ok is False
    assert "missing" in msg.lower() or "mismatch" in msg.lower()
