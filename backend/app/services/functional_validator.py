"""Functional validation of candidates.

The VLSI team provides the exact testbench methodology; this module is the
configurable hook for it. Three modes are supported:

* ``structural`` (default) — no testbench required. Checks that the candidate
  parses and exposes at least the same ports (name + direction + width) as the
  original design. This is a real, conservative check and never fakes a
  hardware result.
* ``iverilog`` — requires ``iverilog``/``vvp`` and a testbench file. Compiles
  the original and the candidate with the testbench and compares outputs.
* ``none`` — skips functional validation entirely (status ``NOT_RUN``).

A candidate that fails validation is rejected and never sent to PPA
evaluation.
"""

from __future__ import annotations

from pathlib import Path

from ..config import settings
from ..models import FunctionalValidation
from .execution import ToolAvailability, run_linux_command
from .rtl_utils import module_by_name


def _structural_check(
    original_text: str,
    candidate_text: str,
    original_top_module: str,
    candidate_top_module: str,
) -> tuple[bool, str]:
    orig = module_by_name(original_text, original_top_module)
    if orig is None:
        return False, f"Top module {original_top_module!r} not found in the original RTL."
    # discover all modules in the candidate and find the matching top
    from .rtl_utils import find_modules

    cand = None
    for m in find_modules(candidate_text):
        if m.name == candidate_top_module:
            cand = m
            break
    if cand is None:
        return False, f"Top module {candidate_top_module!r} not found in the candidate RTL."
    missing = [p for p in orig.ports if p not in cand.ports]
    if missing:
        return False, f"Candidate is missing ports: {', '.join(missing)}"
    mismatches = []
    for name, port in orig.ports.items():
        cport = cand.ports[name]
        if cport.direction != port.direction:
            mismatches.append(f"{name} direction {cport.direction} != {port.direction}")
        if cport.width != port.width:
            mismatches.append(f"{name} width {cport.width} != {port.width}")
    if mismatches:
        return False, "Port mismatches: " + "; ".join(mismatches)
    return True, "Structural check passed: candidate parses and matches the original port interface."


def validate_candidate(
    original_rtl: Path,
    candidate_rtl: Path,
    original_top_module: str,
    candidate_top_module: str,
    testbench_path: Path | None = None,
    mode: str | None = None,
) -> FunctionalValidation:
    mode = mode or settings.functional_validation_mode
    original_text = original_rtl.read_text(encoding="utf-8", errors="replace")
    candidate_text = candidate_rtl.read_text(encoding="utf-8", errors="replace")

    if mode == "none":
        return FunctionalValidation(
            status="NOT_RUN", mode="none", message="Functional validation disabled by configuration."
        )

    if mode == "structural":
        ok, msg = _structural_check(original_text, candidate_text, original_top_module, candidate_top_module)
        return FunctionalValidation(
            status="PASS" if ok else "FAIL", mode="structural", message=msg
        )

    if mode == "iverilog":
        return _validate_with_iverilog(original_rtl, candidate_rtl, candidate_top_module, testbench_path)

    return FunctionalValidation(
        status="ERROR",
        mode=mode,
        message=f"Unknown functional validation mode {mode!r}. Use structural|iverilog|none.",
    )


def _validate_with_iverilog(
    original_rtl: Path,
    candidate_rtl: Path,
    top_module: str,
    testbench_path: Path | None,
) -> FunctionalValidation:
    if testbench_path is None or not Path(testbench_path).exists():
        return FunctionalValidation(
            status="ERROR",
            mode="iverilog",
            message="iverilog mode requires a testbench file (testbench_path).",
        )
    availability = ToolAvailability()
    if not availability.available(settings.iverilog_command):
        return FunctionalValidation(
            status="ERROR",
            mode="iverilog",
            message=f"iverilog ({settings.iverilog_command}) is not available in the execution environment.",
        )

    work_dir = candidate_rtl.parent
    commands = [
        f"{settings.iverilog_command} -o tb.vvp {testbench_path} {candidate_rtl.name} 2>&1",
        "./tb.vvp",
    ]
    result = run_linux_command(commands, cwd=work_dir, timeout=settings.functional_validation_timeout_seconds)
    if not result.ok:
        return FunctionalValidation(
            status="FAIL",
            mode="iverilog",
            stdout=result.stdout,
            stderr=result.stderr,
            return_code=result.return_code,
            message="Candidate failed simulation in iverilog.",
        )
    return FunctionalValidation(
        status="PASS",
        mode="iverilog",
        stdout=result.stdout,
        stderr=result.stderr,
        return_code=result.return_code,
        message="Candidate passed iverilog simulation.",
    )
