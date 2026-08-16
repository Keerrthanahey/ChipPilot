"""ChipPilot backend configuration.

All settings can be overridden through environment variables so the backend
can be moved between machines without editing Python files. A simple ``.env``
file placed in ``backend/.env`` is also supported (KEY=VALUE lines).
"""

from __future__ import annotations

import os
import platform
from dataclasses import dataclass, field
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parent.parent
CHIPPILOT_ROOT_DEFAULT = BACKEND_ROOT.parent


def _load_dotenv(path: Path) -> None:
    """Minimal .env loader. Never overrides already-set environment variables."""
    if not path.exists():
        return
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, _, value = line.partition("=")
        key = key.strip()
        value = value.strip().strip('"').strip("'")
        if key and key not in os.environ:
            os.environ[key] = value


_load_dotenv(BACKEND_ROOT / ".env")


def _env(name: str, default: str) -> str:
    return os.environ.get(name, default)


def _env_bool(name: str, default: bool) -> bool:
    val = os.environ.get(name)
    if val is None:
        return default
    return val.strip().lower() in {"1", "true", "yes", "on"}


def _env_int(name: str, default: int) -> int:
    try:
        return int(os.environ.get(name, default))
    except (TypeError, ValueError):
        return default


@dataclass(frozen=True)
class Settings:
    # ------------------------------------------------------------------ paths
    chippilot_root: Path = field(default_factory=lambda: Path(_env("CHIPPILOT_ROOT", str(CHIPPILOT_ROOT_DEFAULT))))
    backend_root: Path = field(default_factory=lambda: Path(_env("BACKEND_ROOT", str(BACKEND_ROOT))))
    job_root: Path = field(default_factory=lambda: Path(_env("JOB_ROOT", str(BACKEND_ROOT / "jobs"))))
    benchmark_dir: Path = field(default_factory=lambda: Path(_env("BENCHMARK_DIR", str(CHIPPILOT_ROOT_DEFAULT / "rtl_optimized"))))

    # ------------------------------------------------------------ uploads
    max_upload_mb: int = field(default_factory=lambda: _env_int("MAX_UPLOAD_MB", 10))
    allowed_extensions: tuple = ("", ".v", ".sv", ".verilog")

    # ------------------------------------------------------------ execution
    # "auto" -> wsl on Windows, native elsewhere. Can be forced with
    # EXECUTION_MODE=wsl|native
    execution_mode: str = field(default_factory=lambda: _env("EXECUTION_MODE", "auto"))
    wsl_command: str = field(default_factory=lambda: _env("WSL_COMMAND", "wsl.exe"))
    wsl_distro: str = field(default_factory=lambda: _env("WSL_DISTRO", ""))

    # ------------------------------------------------------------ hardware tools
    yosys_command: str = field(default_factory=lambda: _env("YOSYS_COMMAND", "yosys"))
    sta_command: str = field(default_factory=lambda: _env("STA_COMMAND", "sta"))
    iverilog_command: str = field(default_factory=lambda: _env("IVERILOG_COMMAND", "iverilog"))
    openroad_command: str = field(default_factory=lambda: _env("OPENROAD_COMMAND", "openroad"))

    # LIB path. In WSL mode this should be a path visible inside WSL (e.g.
    # /home/user/.../sky130_fd_sc_hd__tt_025C_1v80.lib). A Windows path is
    # translated automatically when lib_is_wsl_path is False.
    lib_path: str = field(default_factory=lambda: _env("LIB_PATH", _env("LIB", "")))
    lib_is_wsl_path: bool = field(default_factory=lambda: _env_bool("LIB_IS_WSL_PATH", True))

    # STA script used by the copied job-local evaluation flow. Defaults to the
    # VLSI team's datapath_sta.tcl. Point at scripts/fifo_sta.tcl, mac_sta.tcl,
    # alu_sta.tcl etc. if a design needs a different port set.
    sta_script: str = field(default_factory=lambda: _env("STA_SCRIPT", "scripts/datapath_sta.tcl"))
    evaluate_script: str = field(default_factory=lambda: _env("EVALUATE_SCRIPT", "scripts/evaluate_design.sh"))

    # ------------------------------------------------------------ search budget
    max_candidates: int = field(default_factory=lambda: _env_int("MAX_CANDIDATES", 20))
    max_generations: int = field(default_factory=lambda: _env_int("MAX_GENERATIONS", 5))
    max_runtime_seconds: int = field(default_factory=lambda: _env_int("MAX_RUNTIME_SECONDS", 600))

    # ------------------------------------------------------------ timeouts
    evaluation_timeout_seconds: int = field(default_factory=lambda: _env_int("EVALUATION_TIMEOUT_SECONDS", 300))
    openroad_timeout_seconds: int = field(default_factory=lambda: _env_int("OPENROAD_TIMEOUT_SECONDS", 600))
    functional_validation_timeout_seconds: int = field(
        default_factory=lambda: _env_int("FUNCTIONAL_VALIDATION_TIMEOUT_SECONDS", 120)
    )

    # ------------------------------------------------------------ validation
    # "structural" | "iverilog" | "none"
    functional_validation_mode: str = field(default_factory=lambda: _env("FUNCTIONAL_VALIDATION_MODE", "structural"))

    # ------------------------------------------------------------ openroad
    openroad_script: str = field(default_factory=lambda: _env("OPENROAD_SCRIPT", ""))

    # ------------------------------------------------------------ objective
    # "minimize_area" | "minimize_delay" | "balanced"
    objective: str = field(default_factory=lambda: _env("OBJECTIVE", "minimize_area"))

    @property
    def effective_execution_mode(self) -> str:
        if self.execution_mode == "auto":
            return "wsl" if platform.system() == "Windows" else "native"
        return self.execution_mode

    @property
    def max_upload_bytes(self) -> int:
        return self.max_upload_mb * 1024 * 1024


settings = Settings()
