"""OpenROAD physical-design runner.

Runs ONLY on the single best feasible candidate selected by the search engine.

The VLSI team supplies the OpenROAD flow script / technology configuration.
Until that is provided, this runner reports ``SKIPPED`` with a clear message —
it never invents physical-design metrics.
"""

from __future__ import annotations

from pathlib import Path

from ..config import settings
from ..models import CandidateRecord, PhysicalDesignResult
from .execution import ToolAvailability, resolve_lib_path, run_linux_command


class OpenRoadRunner:
    def __init__(self) -> None:
        self.availability = ToolAvailability()

    def _flow_script(self, job_dir: Path) -> Path | None:
        """Locate the OpenROAD flow script (job-local or configured)."""
        if settings.openroad_script:
            p = Path(settings.openroad_script)
            if not p.is_absolute():
                p = job_dir / p
            return p if p.exists() else None
        candidate = job_dir / "openroad" / "flow.tcl"
        return candidate if candidate.exists() else None

    def run(self, job_dir: Path, candidate: CandidateRecord, top_module: str) -> PhysicalDesignResult:
        if candidate is None or candidate.metrics is None:
            return PhysicalDesignResult(
                status="SKIPPED",
                error="No feasible candidate selected; OpenROAD requires a validated design.",
            )

        rtl_path = job_dir / candidate.rtl_path
        if not rtl_path.exists():
            return PhysicalDesignResult(
                status="FAILED", error=f"Selected candidate RTL not found: {rtl_path}"
            )

        if not self.availability.available(settings.openroad_command):
            return PhysicalDesignResult(
                status="SKIPPED",
                error=(
                    f"OpenROAD ({settings.openroad_command}) is not available in the "
                    f"execution environment. Configure OPENROAD_SCRIPT and install OpenROAD "
                    f"to enable physical design."
                ),
            )

        flow = self._flow_script(job_dir)
        if flow is None:
            return PhysicalDesignResult(
                status="SKIPPED",
                error=(
                    "OpenROAD is installed but no flow script is configured. "
                    "Set OPENROAD_SCRIPT (VLSI team provides the flow)."
                ),
            )

        work_dir = job_dir / "openroad"
        work_dir.mkdir(parents=True, exist_ok=True)

        env = {
            "TOP": top_module,
            "RTL": str(rtl_path),
            "LIB": resolve_lib_path(),
        }
        commands = [
            f"cp {rtl_path.name} design.v 2>/dev/null || true",
            f"{settings.openroad_command} -no_init -exit {flow.name}",
        ]
        result = run_linux_command(commands, cwd=work_dir, env=env, timeout=settings.openroad_timeout_seconds)

        # collect artifacts that actually exist (never invent metrics)
        artifacts: dict[str, str] = {}
        metrics: dict[str, str] = {}
        if result.ok:
            status = "COMPLETED"
        else:
            status = "TIMEOUT" if result.timed_out else "FAILED"

        for name in sorted(p.name for p in work_dir.iterdir() if p.is_file()):
            rel = f"openroad/{name}"
            artifacts[name] = rel
            # surface small text outputs as metrics for the frontend
            if name.endswith((".json", ".csv", ".txt", ".rpt")):
                try:
                    text = (work_dir / name).read_text(encoding="utf-8", errors="replace")[:4000]
                    metrics[name] = text
                except OSError:
                    pass

        return PhysicalDesignResult(
            status=status,
            metrics=metrics,
            artifacts=artifacts,
            stdout=result.stdout,
            stderr=result.stderr,
            error=None if result.ok else (result.stderr[:1200] or "OpenROAD flow failed."),
        )
