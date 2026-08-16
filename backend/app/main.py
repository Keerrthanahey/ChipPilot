"""ChipPilot backend — FastAPI application entry point.

Run with:

    uvicorn app.main:app --host 0.0.0.0 --port 8000

See backend/README.md for configuration (WSL, Yosys, OpenSTA, LIB).
"""

from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .api import jobs, results, upload
from .config import settings
from .schemas import SystemCheck
from .services.execution import ToolAvailability

app = FastAPI(
    title="ChipPilot Backend",
    description="AI-assisted RTL design-space exploration for ASIC PPA optimization.",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # development: frontend may run on any origin
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(upload.router, prefix="/api", tags=["upload"])
app.include_router(jobs.router, prefix="/api", tags=["jobs"])
app.include_router(results.router, prefix="/api", tags=["results"])


@app.get("/health", tags=["system"])
async def health() -> dict:
    return {"status": "ok", "backend": "chip-pilot"}


@app.get("/system/status", response_model=SystemCheck, tags=["system"])
async def system_status() -> SystemCheck:
    info = ToolAvailability().check_all()
    return SystemCheck(**info)


@app.get("/", tags=["system"])
async def root() -> dict:
    return {
        "name": "ChipPilot Backend",
        "version": "0.1.0",
        "endpoints": {
            "POST /api/upload": "Upload a Verilog RTL file",
            "POST /api/optimize": "Start the optimization pipeline for a job",
            "GET /api/job/{id}/status": "Poll job progress",
            "GET /api/job/{id}/results": "Get the final result JSON",
            "GET /api/job/{id}/candidates": "Get the candidate history",
            "GET /api/job/{id}/pareto": "Get structured Pareto data",
            "GET /api/job/{id}/reports": "List/download raw reports",
            "GET /api/job/{id}/optimized-rtl": "Download the optimized RTL",
            "GET /system/status": "Check WSL/Yosys/OpenSTA/LIB availability",
        },
        "docs": "/docs",
    }
