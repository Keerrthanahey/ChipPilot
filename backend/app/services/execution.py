"""Execution layer for Linux-based hardware commands.

The FastAPI backend runs on the host (Windows in development). The hardware
flow (Yosys / OpenSTA / OpenROAD) is Linux-only, so commands are dispatched
through WSL by default. On a Linux host the backend can run natively.

Two execution modes:

* ``native`` — commands run directly (use this when the backend itself runs
  inside WSL / Linux where the EDA tools are installed).
* ``wsl``    — commands run through ``wsl.exe bash -lc "..."``.

Path translation between Windows ``C:\\...`` paths and WSL ``/mnt/c/...``
paths is handled here so the rest of the backend can always use plain
``Path`` objects.
"""

from __future__ import annotations

import os
import shlex
import subprocess
import sys
import time
from dataclasses import dataclass
from pathlib import Path

from ..config import settings


class ToolNotFoundError(RuntimeError):
    """Raised when a required hardware tool is missing from the environment."""


@dataclass
class CommandResult:
    stdout: str
    stderr: str
    return_code: int
    elapsed_seconds: float
    timed_out: bool = False

    @property
    def ok(self) -> bool:
        return self.return_code == 0 and not self.timed_out


class ToolAvailability:
    def __init__(self) -> None:
        self.execution_mode = settings.effective_execution_mode
        self._cache: dict[str, bool] = {}

    def _check(self, tool: str) -> bool:
        """Return True if ``tool`` is reachable inside the execution target."""
        if self.execution_mode == "wsl":
            code = f"command -v {shlex.quote(tool)} >/dev/null 2>&1 && echo FOUND || echo MISSING"
            res = run_linux_command([code], timeout=30)
            return "FOUND" in res.stdout
        # native
        from shutil import which

        return which(tool) is not None

    def available(self, tool: str) -> bool:
        if tool not in self._cache:
            try:
                self._cache[tool] = self._check(tool)
            except Exception:
                self._cache[tool] = False
        return self._cache[tool]

    def require(self, tool: str) -> None:
        if not self.available(tool):
            raise ToolNotFoundError(
                f"Required tool {tool!r} was not found in the {self.execution_mode} environment. "
                f"Install it inside WSL/Linux or configure its command via environment variables. "
                f"See backend/README.md."
            )

    def lib_found(self) -> tuple[bool, str]:
        lib = resolve_lib_path()
        if not lib:
            return False, "LIB_PATH (or LIB) is not configured."
        if self.execution_mode == "wsl":
            res = run_linux_command([f"test -f {shlex.quote(str(lib))} && echo OK || echo MISSING"], timeout=30)
            return "OK" in res.stdout, f"LIB_PATH={lib}"
        return Path(lib).exists(), f"LIB_PATH={lib}"

    def check_all(self) -> dict:
        yosys = self.available(settings.yosys_command)
        sta = self.available(settings.sta_command)
        iverilog = self.available(settings.iverilog_command)
        openroad = self.available(settings.openroad_command)
        lib_found, lib_err = self.lib_found()
        return {
            "execution_mode": self.execution_mode,
            "wsl_available": self.execution_mode == "wsl",
            "yosys_available": yosys,
            "opensta_available": sta,
            "iverilog_available": iverilog,
            "openroad_available": openroad,
            "lib_path": resolve_lib_path() or "",
            "lib_found": lib_found,
            "lib_error": None if lib_found else lib_err,
            "message": (
                "All hardware tools and the technology library are available."
                if (yosys and sta and lib_found)
                else "Some hardware tools are missing. Install them before running evaluations (see backend/README.md)."
            ),
        }


# --------------------------------------------------------------------------- paths


def is_windows_path(p: str | os.PathLike) -> bool:
    s = str(p)
    return len(s) > 1 and s[1] == ":" and s[0].isalpha()


def win_to_wsl(p: str | os.PathLike) -> str:
    """Translate a Windows path like C:\\foo\\bar to /mnt/c/foo/bar."""
    s = str(p).replace("\\", "/")
    if not is_windows_path(s):
        return s
    drive = s[0].lower()
    rest = s[2:]
    return f"/mnt/{drive}{rest}"


def resolve_lib_path() -> str:
    """Return the technology library path as seen from the execution target."""
    lib = settings.lib_path
    if not lib:
        return ""
    if settings.effective_execution_mode == "wsl":
        if settings.lib_is_wsl_path:
            return lib
        return win_to_wsl(lib)
    # native mode: translate a Windows path back to a normal path
    return str(lib).replace("\\", "/")


def path_for_execution(p: str | os.PathLike) -> str:
    """Convert a host path to a path usable by the execution target."""
    if settings.effective_execution_mode == "wsl":
        return win_to_wsl(p)
    return str(p)


def host_path_from_execution(p: str) -> Path:
    """Convert a WSL path back into a host path (for locating reports)."""
    if settings.effective_execution_mode == "wsl" and p.startswith("/mnt/"):
        parts = p.split("/")
        # /mnt/c/foo -> C:\foo
        drive = parts[2]
        rest = "/".join(parts[3:])
        return Path(f"{drive.upper()}:\\{rest}")
    return Path(p)


# --------------------------------------------------------------------------- running


def run_linux_command(
    commands: list[str],
    cwd: Path | None = None,
    env: dict[str, str] | None = None,
    timeout: int | None = None,
    mode: str | None = None,
) -> CommandResult:
    """Run one or more bash commands in the execution target.

    ``commands`` is a list of bash statements executed in order in a single
    shell. ``env`` is exported into the shell before execution.
    """
    mode = mode or settings.effective_execution_mode
    script = "\n".join(commands)
    start = time.monotonic()

    if mode == "wsl":
        env_prefix = " ".join(f"export {k}={shlex.quote(v)};" for k, v in (env or {}).items())
        full = f"{env_prefix} {script}" if env_prefix else script
        proc_cwd = None  # cwd handled inside the shell via `cd`
        if cwd is not None:
            full = f"cd {shlex.quote(path_for_execution(cwd))} && {full}"
        args = _wsl_invocation() + ["bash", "-lc", full]
    else:
        args = ["bash", "-lc", script]
        proc_cwd = str(cwd) if cwd else None

    try:
        proc = subprocess.run(
            args,
            capture_output=True,
            text=True,
            cwd=proc_cwd,
            timeout=timeout,
        )
        timed_out = False
        returncode = proc.returncode
        stdout = proc.stdout
        stderr = proc.stderr
    except subprocess.TimeoutExpired as exc:
        timed_out = True
        returncode = -1
        stdout = exc.stdout or "" if isinstance(exc.stdout, str) else ""
        stderr = (exc.stderr or "") if isinstance(exc.stderr, str) else "TIMEOUT"
    elapsed = time.monotonic() - start
    return CommandResult(
        stdout=stdout,
        stderr=stderr,
        return_code=returncode,
        elapsed_seconds=round(elapsed, 3),
        timed_out=timed_out,
    )


def _wsl_invocation() -> list[str]:
    cmd = [settings.wsl_command]
    if settings.wsl_distro:
        cmd += ["-d", settings.wsl_distro]
    return cmd


def check_tool_requirements() -> None:
    """Raise ToolNotFoundError if any required EDA tool is missing."""
    if settings.effective_execution_mode == "wsl":
        try:
            run_linux_command(["true"], timeout=30)
        except FileNotFoundError as exc:
            raise ToolNotFoundError(
                f"WSL command {settings.wsl_command!r} could not be started. "
                f"Install WSL or configure EXECUTION_MODE=native."
            ) from exc
    availability = ToolAvailability()
    availability.require(settings.yosys_command)
    availability.require(settings.sta_command)
    if not resolve_lib_path():
        raise ToolNotFoundError(
            "LIB_PATH (or LIB) is not configured. Set LIB_PATH to the sky130 "
            "technology library as seen from the execution target."
        )
