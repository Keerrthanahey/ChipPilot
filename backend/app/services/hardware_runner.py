"""Hardware evaluation runner.

This module is the *only* place that calls the existing VLSI evaluation flow:

    ./scripts/evaluate_design.sh <rtl_file> <top_module>

        Yosys -> netlist -> OpenSTA -> PPA extraction

It contains no Yosys/OpenSTA logic of its own. The scripts are copied into an
isolated per-job working directory (with LF line endings so WSL bash can run
them) and executed through the configurable execution layer.
"""

from __future__ import annotations

import shutil
import time
from pathlib import Path

from ..config import settings
from ..models import HardwareEvaluation
from .execution import ToolNotFoundError, check_tool_requirements, resolve_lib_path, run_linux_command
from .ppa_parser import parse_ppa_from_logs


def _lf_normalize_copy(src: Path, dst: Path) -> None:
    """Copy a text file converting CRLF -> LF (required for WSL bash)."""
    data = src.read_bytes()
    data = data.replace(b"\r\n", b"\n")
    dst.write_bytes(data)


def copy_scripts(scripts_src: Path, dest: Path) -> Path:
    """Copy the VLSI scripts into a job workspace with LF line endings."""
    dest.mkdir(parents=True, exist_ok=True)
    for item in scripts_src.iterdir():
        if item.is_file():
            _lf_normalize_copy(item, dest / item.name)
    return dest


def _script_for_job(work_dir: Path, top: str) -> str:
    """Return the relative path of the evaluation script to invoke.

    Uses the verbatim VLSI flow by default. If a different STA script is
    configured, a thin job-local wrapper that mirrors evaluate_design.sh but
    calls the chosen STA script is generated instead.
    """
    default_script = "scripts/datapath_sta.tcl"
    if settings.sta_script == default_script and settings.evaluate_script == "scripts/evaluate_design.sh":
        return "scripts/evaluate_design.sh"

    # Build a job-local evaluate_design.sh that mirrors the VLSI flow.
    netlist = f"reports/{top}_netlist.v"
    yosys_log = f"reports/{top}_yosys.log"
    sta_log = f"reports/{top}_sta.log"
    wrapper = work_dir / "scripts" / "evaluate_design.sh"
    content = (
        "#!/bin/bash\n"
        "set -e\n"
        f'RTL="$1"\n'
        f'TOP="$2"\n'
        f'NETLIST="{netlist}"\n'
        f'YOSYS_LOG="{yosys_log}"\n'
        f'STA_LOG="{sta_log}"\n'
        "./scripts/run_synth.sh \"$RTL\" \"$TOP\" \"$NETLIST\"\n"
        f'./scripts/run_sta.sh "$NETLIST" "$TOP" "{settings.sta_script}" "$STA_LOG"\n'
        "./scripts/extract_ppa.sh \"$YOSYS_LOG\" \"$STA_LOG\"\n"
    )
    wrapper.write_bytes(content.replace("\r\n", "\n").encode("utf-8"))
    return "scripts/evaluate_design.sh"


def evaluate_rtl(
    rtl_path: Path,
    top_module: str,
    job_dir: Path,
    tag: str,
    timeout: int | None = None,
) -> HardwareEvaluation:
    """Evaluate a single RTL design through the existing VLSI flow.

    Args:
        rtl_path:   path to the Verilog file to evaluate.
        top_module: the top module name.
        job_dir:    isolated job workspace root.
        tag:        label used for the work/report subdirectories
                    (e.g. "original" or "candidate_001").

    Returns:
        A HardwareEvaluation with status COMPLETED/FAILED/TIMEOUT/TOOLS_MISSING.
    """
    rtl_path = Path(rtl_path)
    if not rtl_path.exists():
        return HardwareEvaluation(status="FAILED", error=f"RTL file does not exist: {rtl_path}")

    work_dir = job_dir / "work" / tag
    reports_dir = job_dir / "reports" / tag
    work_dir.mkdir(parents=True, exist_ok=True)
    reports_dir.mkdir(parents=True, exist_ok=True)
    (work_dir / "reports").mkdir(parents=True, exist_ok=True)

    # 1. copy scripts (LF-normalized) + RTL into the isolated work dir
    try:
        copy_scripts(settings.chippilot_root / "scripts", work_dir / "scripts")
    except OSError as exc:
        return HardwareEvaluation(status="FAILED", error=f"Could not stage VLSI scripts: {exc}")

    design_v = work_dir / "design.v"
    try:
        shutil.copyfile(rtl_path, design_v)
    except OSError as exc:
        return HardwareEvaluation(status="FAILED", error=f"Could not stage RTL file: {exc}")

    eval_script = _script_for_job(work_dir, top_module)

    # 2. verify tools are present (clear error if not)
    try:
        check_tool_requirements()
    except ToolNotFoundError as exc:
        return HardwareEvaluation(status="TOOLS_MISSING", error=str(exc))

    # 3. invoke the hardware evaluator
    env = {"LIB": resolve_lib_path()}
    commands = [f"bash {eval_script} design.v {top_module}"]
    timeout = timeout or settings.evaluation_timeout_seconds
    result = run_linux_command(commands, cwd=work_dir, env=env, timeout=timeout)

    base = work_dir / "reports"
    yosys_log = base / f"{top_module}_yosys.log"
    sta_log = base / f"{top_module}_sta.log"
    netlist = base / f"{top_module}_netlist.v"

    reports_meta: dict[str, str] = {}
    for kind, path in (("yosys_log", yosys_log), ("sta_log", sta_log), ("netlist", netlist)):
        if path.exists():
            reports_meta[kind] = str(path)

    # preserve the raw reports inside the job's report tree
    for kind, path in reports_meta.items():
        dst = reports_dir / f"{kind}.log" if kind.endswith("log") else reports_dir / f"{kind}.v"
        try:
            shutil.copyfile(Path(path), dst)
        except OSError:
            pass

    eval_result = HardwareEvaluation(
        status="COMPLETED" if result.ok else ("TIMEOUT" if result.timed_out else "FAILED"),
        stdout=result.stdout,
        stderr=result.stderr,
        return_code=result.return_code,
        elapsed_seconds=result.elapsed_seconds,
        reports=reports_meta,
    )

    # 4. parse PPA from the raw reports
    if yosys_log.exists() or sta_log.exists():
        metrics, worst_path = parse_ppa_from_logs(yosys_log, sta_log)
        eval_result.metrics = metrics
        eval_result.worst_path = worst_path
    else:
        eval_result.error = _summarize_error(result.stdout, result.stderr)

    # A completed run must still have produced metrics; otherwise it failed.
    if eval_result.status == "COMPLETED" and (eval_result.metrics is None or eval_result.metrics.area is None):
        eval_result.status = "FAILED"
        if not eval_result.error:
            eval_result.error = _summarize_error(result.stdout, result.stderr)

    return eval_result


def _summarize_error(stdout: str, stderr: str, limit: int = 1500) -> str:
    combined = (stderr + "\n" + stdout).strip()
    if not combined:
        return "Evaluation produced no output."
    lines = [ln for ln in combined.splitlines() if ln.strip()]
    if len(lines) > 12:
        lines = lines[:6] + ["..."] + lines[-4:]
    summary = "\n".join(lines)
    if len(summary) > limit:
        summary = summary[:limit] + "\n...(truncated)"
    return summary
