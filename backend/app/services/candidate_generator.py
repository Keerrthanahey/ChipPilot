"""Candidate generation.

MODE 1: benchmark candidates selected from the repository's ``rtl_optimized/``
        directory (the VLSI team's known-good pipelined variants).

MODE 2: a plugin interface (``BaseCandidateGenerator``) so the AI team can plug
        in LLM/RAG/ML-based candidate generation later without changing the rest
        of the backend. A conservative built-in mutation generator
        (``PipelineMutationGenerator``) is provided as a reference plugin.

The module is deliberately replaceable: nothing else in the backend imports the
concrete generators.
"""

from __future__ import annotations

import hashlib
import re
from dataclasses import dataclass, field
from pathlib import Path
from typing import Callable, Optional, Protocol

from ..config import settings
from .rtl_utils import find_modules

# --------------------------------------------------------------------------- contracts


@dataclass
class GeneratedCandidate:
    rtl_text: str
    top_module: str
    transformation: str
    parent_generation: int = 1
    description: str = ""

    @property
    def content_hash(self) -> str:
        return hashlib.sha256(self.rtl_text.encode("utf-8")).hexdigest()[:16]


class BaseCandidateGenerator(Protocol):
    name: str

    def generate(
        self,
        original_rtl_text: str,
        original_top_module: str,
        max_candidates: int,
        context: Optional[dict] = None,
    ) -> list[GeneratedCandidate]:
        ...


# --------------------------------------------------------------------------- helpers


def _strip_design_suffixes(name: str) -> str:
    for suffix in ("_original", "_baseline", "_v1", "_baseline_original"):
        if name.endswith(suffix):
            return name[: -len(suffix)]
    return name


def _extract_reg_widths(text: str) -> dict[str, int]:
    """Best-effort width lookup for ``reg [MSB:LSB] name`` declarations."""
    widths: dict[str, int] = {}
    # handle the common `reg [31:0] s1, s2;` style
    decl = re.compile(r"\breg\s*\[\s*(\d+)\s*:\s*(\d+)\s*\]\s*([A-Za-z_][A-Za-z0-9_$, ]*)\s*;")
    for m in decl.finditer(text):
        try:
            width = abs(int(m.group(1)) - int(m.group(2))) + 1
        except ValueError:
            continue
        for name in m.group(3).replace(" ", "").split(","):
            if name:
                widths[name] = width
    return widths


# --------------------------------------------------------------------------- MODE 1: benchmark


class BenchmarkCandidateGenerator:
    """Selects known-good candidates from ``rtl_optimized/``."""

    name = "benchmark"

    def __init__(self, benchmark_dir: Path | None = None) -> None:
        self.benchmark_dir = Path(benchmark_dir or settings.benchmark_dir)

    def generate(
        self,
        original_rtl_text: str,
        original_top_module: str,
        max_candidates: int,
        context: Optional[dict] = None,
    ) -> list[GeneratedCandidate]:
        # benchmark variants are emitted only in the first (benchmark) phase
        if context and context.get("phase") == "mutate":
            return []
        if not self.benchmark_dir.exists():
            return []
        design = _strip_design_suffixes(original_top_module)
        candidates: list[GeneratedCandidate] = []
        for f in sorted(self.benchmark_dir.glob("*.v")):
            text = f.read_text(encoding="utf-8", errors="replace")
            mods = find_modules(text)
            if not mods:
                continue
            mod_name = mods[0].name
            # a benchmark candidate matches when its module name extends the
            # design name, e.g. deep_chain -> deep_chain_pipelined
            if mod_name != design and not mod_name.startswith(design + "_"):
                continue
            suffix = mod_name[len(design):].lstrip("_") if mod_name.startswith(design) else ""
            transformation = suffix or f.stem
            candidates.append(
                GeneratedCandidate(
                    rtl_text=text,
                    top_module=mod_name,
                    transformation=f"benchmark:{transformation}",
                    parent_generation=1,
                    description=f"Known-good benchmark variant '{mod_name}' from rtl_optimized/.",
                )
            )
            if len(candidates) >= max_candidates:
                break
        return candidates


# --------------------------------------------------------------------------- MODE 2: mutation plugin


class PipelineMutationGenerator:
    """Conservative plugin that inserts pipeline registers into a chain-style
    combinational datapath.

    Only the exact pattern ``s1 = <expr>; s2 = <expr of s1, input>; ... sN = ...``
    with a single registered output ``y <= sN`` is transformed. Anything else is
    left untouched (the generator yields no candidates) so that we never emit
    broken Verilog for designs we do not understand.
    """

    name = "pipeline_mutation"

    _CHAIN_RE = re.compile(
        r"always\s*@\s*\(\s*\*\s*\)\s*begin\s*"
        r"(?P<body>(?:[^;]+;\s*)+)"
        r"end",
        re.S,
    )
    _ASSIGN_RE = re.compile(r"\b(?P<lhs>\w+)\s*=\s*(?P<rhs>[^;]+);")
    _POSEDGE_RE = re.compile(r"always\s*@\s*\(\s*posedge\s+(\w+)\s*\)\s*begin(?P<body>.*?)end", re.S)
    _REG_OUT_RE = re.compile(r"\b(\w+)\s*<=\s*(\w+)\s*;")

    def generate(
        self,
        original_rtl_text: str,
        original_top_module: str,
        max_candidates: int,
        context: Optional[dict] = None,
    ) -> list[GeneratedCandidate]:
        # mutation plugins run only after the benchmark phase
        if context and context.get("phase") == "benchmark":
            return []
        parsed = self._parse_chain(original_rtl_text)
        if parsed is None:
            return []
        chain, clock, output_name, width, module_name = parsed
        n = len(chain)

        candidates: list[GeneratedCandidate] = []
        # try 2..3 stages (n-1 stage splits max)
        max_stages = min(3, n)
        for stages in range(2, max_stages + 1):
            if len(candidates) >= max_candidates:
                break
            boundaries = [round(n * i / stages) for i in range(1, stages)]
            boundaries = sorted(set(b for b in boundaries if 0 < b < n))
            if not boundaries:
                continue
            rtl = self._build_pipelined(
                module_name=module_name,
                ports_text=self._ports_text(original_rtl_text, module_name),
                clock=clock,
                output_name=output_name,
                width=width,
                chain=chain,
                boundaries=boundaries,
            )
            candidates.append(
                GeneratedCandidate(
                    rtl_text=rtl,
                    top_module=f"{module_name}_pipelined_{stages}",
                    transformation=f"pipeline_insertion:{stages}stage",
                    parent_generation=2,
                    description=f"Inserted {stages}-stage pipeline into chain datapath ({n} levels).",
                )
            )
        return candidates

    # ------------------------------------------------------------------ parsing

    def _parse_chain(self, text: str) -> Optional[tuple]:
        m = self._CHAIN_RE.search(text)
        if not m:
            return None
        body = m.group("body")
        assigns: list[tuple[str, str]] = []
        for am in self._ASSIGN_RE.finditer(body):
            lhs, rhs = am.group("lhs"), am.group("rhs").strip()
            assigns.append((lhs, rhs))
        if not assigns:
            return None

        # posedge block with a single registered output y <= sN
        posedge = None
        for pm in self._POSEDGE_RE.finditer(text):
            body_pm = pm.group("body") or ""
            ro = self._REG_OUT_RE.search(body_pm)
            if ro and ro.group(2) == assigns[-1][0]:
                posedge = (pm.group(1), ro.group(1))
                break
        if posedge is None:
            return None
        clock, output_name = posedge

        # chain validation: each lhs is unique, rhs references previous lhs or inputs
        lhs_set = {lhs for lhs, _ in assigns}
        if len(lhs_set) != len(assigns):
            return None
        chain: list[tuple[str, str]] = []
        prev = None
        for lhs, rhs in assigns:
            symbols = re.findall(r"\b[A-Za-z_][A-Za-z0-9_]*\b", rhs)
            if prev is not None and prev not in symbols:
                return None
            chain.append((lhs, rhs))
            prev = lhs

        # width of the output
        reg_widths = _extract_reg_widths(text)
        width = 32
        for lhs, _ in chain:
            if lhs in reg_widths:
                width = reg_widths[lhs]
                break
        mname = None
        mods = find_modules(text)
        if mods:
            mname = mods[0].name
        return chain, clock, output_name, width, mname or "top"

    def _ports_text(self, text: str, module_name: str) -> str:
        m = re.search(rf"\bmodule\s+{re.escape(module_name)}\s*\((.*?)\)\s*;", text, re.S)
        return m.group(1).strip() if m else ""

    # ------------------------------------------------------------------ generation

    def _expand(
        self,
        chain: list[tuple[str, str]],
        end: int,
        boundary_index: int,
        boundary_expr: str | None,
    ) -> str:
        """Return the expression for ``chain[end]``.

        Signals ``chain[boundary_index+1 .. end]`` are expanded to their
        definitions; the boundary signal ``chain[boundary_index]`` (when
        ``>= 0``) is replaced by ``boundary_expr`` (typically a pipeline
        register name).
        """
        expr = chain[end][1]
        for i in range(end, max(boundary_index, 0), -1):
            target = chain[i - 1][0]
            if i - 1 == boundary_index:
                replacement = boundary_expr if boundary_expr is not None else target
            else:
                replacement = chain[i - 1][1]
            expr = re.sub(rf"\b{re.escape(target)}\b", f"({replacement})", expr)
        return expr

    def _build_pipelined(
        self,
        module_name: str,
        ports_text: str,
        clock: str,
        output_name: str,
        width: int,
        chain: list[tuple[str, str]],
        boundaries: list[int],
    ) -> str:
        n = len(chain)
        stage_names = [f"stage{i + 1}" for i in range(len(boundaries))]
        lines: list[str] = []
        lines.append(f"module {module_name}_pipelined_{len(boundaries) + 1} (")
        # re-emit ports: preserve original declarations
        for decl in ports_text.split(","):
            if decl.strip():
                lines.append(f"    {decl.strip()},")
        lines[-1] = lines[-1].rstrip(",")
        lines.append(");")
        for r in stage_names:
            lines.append(f"reg [{width - 1}:0] {r};")
        lines.append("")
        lines.append(f"always @(posedge {clock}) begin")
        # first stage: from inputs to boundary[0]
        first_expr = self._expand(chain, boundaries[0] - 1, -1, None)
        lines.append(f"    {stage_names[0]} <= {first_expr};")
        for idx in range(1, len(boundaries)):
            b_prev = boundaries[idx - 1] - 1
            b_cur = boundaries[idx] - 1
            expr = self._expand(chain, b_cur, b_prev, stage_names[idx - 1])
            lines.append(f"    {stage_names[idx]} <= {expr};")
        last_expr = self._expand(chain, n - 1, boundaries[-1] - 1, stage_names[-1])
        lines.append(f"    {output_name} <= {last_expr};")
        lines.append("end")
        lines.append("")
        lines.append("endmodule")
        return "\n".join(lines)


# --------------------------------------------------------------------------- facade


class CandidateGenerator:
    """Facade with a plugin registry. Replace/extend by registering generators."""

    def __init__(self, generators: list[BaseCandidateGenerator] | None = None) -> None:
        self._generators: list[BaseCandidateGenerator] = []
        self.register(BenchmarkCandidateGenerator())
        self.register(PipelineMutationGenerator())
        for g in generators or []:
            self.register(g)

    def register(self, generator: BaseCandidateGenerator) -> None:
        self._generators.append(generator)

    def generate(
        self,
        original_rtl_text: str,
        original_top_module: str,
        max_candidates: int = 20,
        context: Optional[dict] = None,
    ) -> list[GeneratedCandidate]:
        out: list[GeneratedCandidate] = []
        seen: set[str] = set()
        for gen in self._generators:
            for cand in gen.generate(original_rtl_text, original_top_module, max_candidates, context):
                h = cand.content_hash
                if h in seen:
                    continue
                seen.add(h)
                out.append(cand)
                if len(out) >= max_candidates:
                    return out
        return out


def default_candidate_generator() -> CandidateGenerator:
    return CandidateGenerator()
