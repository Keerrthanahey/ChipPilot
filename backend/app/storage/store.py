"""File-system backed storage for jobs, candidates and results.

JSON files are the persistence mechanism for the first version (per
specification: no PostgreSQL yet). The API surface of ``JobStore`` is small so
it can be swapped for a real database later without touching the services.
"""

from __future__ import annotations

import json
import re
import shutil
import threading
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Optional

from ..config import settings
from ..models import CandidateRecord, FinalResult, ProgressInfo

_JOB_ID_PATTERN = re.compile(r"^[A-Za-z0-9_\-]+$")


class JobStore:
    def __init__(self, root: Path | None = None) -> None:
        self.root = (root or settings.job_root).resolve()
        self.root.mkdir(parents=True, exist_ok=True)
        self._lock = threading.Lock()
        self._job_locks: dict[str, threading.Lock] = {}

    # ------------------------------------------------------------------ helpers
    @staticmethod
    def _now() -> str:
        return datetime.now(timezone.utc).isoformat()

    @staticmethod
    def _safe_write(path: Path, data: Any) -> None:
        path.parent.mkdir(parents=True, exist_ok=True)
        tmp = path.with_suffix(path.suffix + ".tmp")
        tmp.write_text(json.dumps(data, indent=2, default=str), encoding="utf-8")
        for attempt in range(5):
            try:
                tmp.replace(path)
                return
            except OSError:
                if attempt == 4:
                    raise
                time.sleep(0.05 * (attempt + 1))

    @staticmethod
    def _safe_read(path: Path, default: Any) -> Any:
        if not path.exists():
            return default
        try:
            return json.loads(path.read_text(encoding="utf-8"))
        except (json.JSONDecodeError, OSError):
            return default

    def job_lock(self, job_id: str) -> threading.Lock:
        with self._lock:
            return self._job_locks.setdefault(job_id, threading.Lock())

    # ------------------------------------------------------------------ ids
    def create_job_id(self) -> str:
        with self._lock:
            existing = {p.name for p in self.root.iterdir() if p.is_dir()}
            index = 1
            while f"job_{index:03d}" in existing:
                index += 1
            return f"job_{index:03d}"

    # ------------------------------------------------------------------ job dirs
    def job_dir(self, job_id: str) -> Path:
        if not _JOB_ID_PATTERN.match(job_id):
            raise ValueError(f"Invalid job_id: {job_id!r}")
        return self.root / job_id

    def create_job(self, job_id: str, filename: str) -> Path:
        jdir = self.job_dir(job_id)
        for sub in ("original", "candidates", "reports/original", "reports/candidates", "results"):
            (jdir / sub).mkdir(parents=True, exist_ok=True)
        meta = {
            "job_id": job_id,
            "filename": filename,
            "status": "UPLOADED",
            "created_at": self._now(),
            "updated_at": self._now(),
            "top_module": None,
            "progress": ProgressInfo().model_dump(),
            "objective": settings.objective,
        }
        self.save_metadata(job_id, meta)
        return jdir

    def list_jobs(self) -> list[str]:
        with self._lock:
            return sorted(
                p.name for p in self.root.iterdir() if p.is_dir() and p.name.startswith("job_")
            )

    # ------------------------------------------------------------------ metadata
    def load_metadata(self, job_id: str) -> dict[str, Any]:
        return self._safe_read(self.job_dir(job_id) / "metadata.json", {})

    def save_metadata(self, job_id: str, data: dict[str, Any]) -> None:
        data["updated_at"] = self._now()
        self._safe_write(self.job_dir(job_id) / "metadata.json", data)

    def update_metadata(self, job_id: str, **fields: Any) -> dict[str, Any]:
        meta = self.load_metadata(job_id)
        meta.update(fields)
        self.save_metadata(job_id, meta)
        return meta

    def job_exists(self, job_id: str) -> bool:
        return self.job_dir(job_id).exists()

    # ------------------------------------------------------------------ progress
    def save_progress(self, job_id: str, progress: ProgressInfo) -> None:
        data = progress.model_dump()
        self._safe_write(self.job_dir(job_id) / "progress.json", data)
        meta = self.load_metadata(job_id)
        meta["status"] = progress.status
        meta["progress"] = data
        self.save_metadata(job_id, meta)

    def load_progress(self, job_id: str) -> ProgressInfo:
        data = self._safe_read(self.job_dir(job_id) / "progress.json", {})
        return ProgressInfo(**data)

    # ------------------------------------------------------------------ candidates
    def list_candidates(self, job_id: str) -> list[dict[str, Any]]:
        return self._safe_read(self.job_dir(job_id) / "candidates.json", [])

    def append_candidate(self, job_id: str, candidate: CandidateRecord) -> None:
        cands = self.list_candidates(job_id)
        for i, c in enumerate(cands):
            if c.get("candidate_id") == candidate.candidate_id:
                cands[i] = candidate.model_dump()
                break
        else:
            cands.append(candidate.model_dump())
        self._safe_write(self.job_dir(job_id) / "candidates.json", cands)

    def update_candidate(self, job_id: str, candidate: CandidateRecord) -> None:
        self.append_candidate(job_id, candidate)

    # ------------------------------------------------------------------ results
    def save_final_result(self, job_id: str, result: FinalResult) -> None:
        self._safe_write(self.job_dir(job_id) / "results" / "final_result.json", result.model_dump())

    def load_final_result(self, job_id: str) -> Optional[dict[str, Any]]:
        return self._safe_read(self.job_dir(job_id) / "results" / "final_result.json", None)

    def list_report_files(self, job_id: str) -> list[str]:
        base = self.job_dir(job_id) / "reports"
        if not base.exists():
            return []
        return sorted(
            str(p.relative_to(self.job_dir(job_id))).replace("\\", "/")
            for p in base.rglob("*")
            if p.is_file()
        )

    def delete_job(self, job_id: str) -> None:
        shutil.rmtree(self.job_dir(job_id), ignore_errors=True)
        with self._lock:
            self._job_locks.pop(job_id, None)
