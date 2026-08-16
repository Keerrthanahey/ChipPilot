# ChipPilot Backend

FastAPI orchestration layer for ChipPilot's RTL design-space exploration
(DSE). The backend wraps the VLSI team's existing evaluation flow
(`scripts/evaluate_design.sh` → Yosys → OpenSTA → `extract_ppa.sh`), runs a
search over functionally-equivalent RTL candidates, and calls OpenROAD **only**
on the single best feasible candidate.

```
POST /api/upload ──► job workspace (isolated per job)
POST /api/optimize ─► background thread:
                       baseline PPA ─► generate candidates ─► functional
                       validation ─► Yosys+OpenSTA per candidate ─► select
                       best feasible ─► OpenROAD (final candidate) ─► done
GET  /api/job/{id}/status|results|candidates|pareto|reports|optimized-rtl
```

## Requirements

- Python 3.11+ (`requirements.txt`)
- On **Windows**, [WSL](https://learn.microsoft.com/en-us/windows/wsl/install)
  with the hardware tools installed inside it. On **Linux**, native tools.
- Hardware tools (provided by the VLSI team): `yosys`, `openroad`, `sta`
  (OpenSTA), optional `iverilog`, and a Liberty library (`.lib`) for the
  technology node (e.g. SkyWater `sky130_fd_sc_hd__*.lib`).

> The backend **never fabricates PPA numbers**. If the tools or `LIB_PATH` are
> missing, `GET /api/system/status` reports the exact gap and jobs fail with a
> clear `TOOLS_MISSING` / `FAILED` message. The automated tests run with a fake
> evaluator + fake OpenROAD so the whole pipeline is verifiable offline.

## Setup

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate          # Windows  (source .venv/bin/activate on Linux)
pip install -r requirements.txt
```

### Environment configuration

Copy to `backend/.env` (all keys optional — sensible defaults exist):

```ini
# Execution environment: auto (wsl on Windows, native elsewhere) | wsl | native
EXECUTION_MODE=auto
WSL_DISTRO=Ubuntu-22.04

# Hardware tools (commands must resolve inside the execution environment)
YOSYS_COMMAND=yosys
STA_COMMAND=sta
OPENROAD_COMMAND=openroad
IVERILOG_COMMAND=iverilog

# Technology library path. In WSL mode this is a WSL path unless
# LIB_IS_WSL_PATH=false (a Windows path is then translated automatically).
LIB_PATH=/home/vlsi/pdk/sky130_fd_sc_hd__tt_025C_1v80.lib
LIB_IS_WSL_PATH=true

# Evaluation flow (VLSI team scripts, relative to the repo root)
EVALUATE_SCRIPT=scripts/evaluate_design.sh
STA_SCRIPT=scripts/datapath_sta.tcl

# DSE search budget
MAX_CANDIDATES=20
MAX_GENERATIONS=5
MAX_RUNTIME_SECONDS=600

# Objective: minimize_area | minimize_delay | balanced
OBJECTIVE=minimize_area

# Functional validation: structural | iverilog | none
FUNCTIONAL_VALIDATION_MODE=structural

# OpenROAD flow script (VLSI team provides the flow)
OPENROAD_SCRIPT=
```

## Run

```bash
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

- Interactive API docs: http://localhost:8000/docs
- Tool/environment probe: `GET /api/system/status`

## API

| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/api/upload` | Multipart upload of a `.v`/`.sv` file; creates an isolated job. Returns `job_id`, detected top module. |
| `POST` | `/api/optimize` | Start the DSE pipeline in the background. Body: `{"job_id": "...", "top_module": "...", "max_candidates": 20}` (top_module optional if auto-detected). |
| `GET` | `/api/job/{id}/status` | Poll state: `progress` counters, `status` (`RUNNING`/`BASELINE_EVALUATION`/`GENERATING_CANDIDATES`/`FUNCTIONAL_VALIDATION`/`EVALUATING_CANDIDATES`/`SELECTING_BEST`/`PHYSICAL_DESIGN`/`COMPLETED`/`FAILED`), `message`. |
| `GET` | `/api/job/{id}/results` | Final result: original + best-candidate metrics, improvement, Pareto set, physical-design result. `202` while running. |
| `GET` | `/api/job/{id}/candidates` | Full candidate history (functional/evaluation status, PPA metrics). |
| `GET` | `/api/job/{id}/pareto` | Pareto-optimal candidates (area / delay). |
| `GET` | `/api/job/{id}/reports?download=true` | List or download the raw Yosys/OpenSTA reports as a zip. |
| `GET` | `/api/job/{id}/optimized-rtl` | Download the optimized RTL of the selected best candidate. |
| `GET` | `/api/job/{id}/raw?path=reports/...` | Read a specific report file (confined to the job workspace). |
| `GET` | `/health`, `/` | Health and endpoint listing. |

### Quick example

```bash
# upload
curl -X POST http://localhost:8000/api/upload -F "file=@rtl/deep_chain_original.v"

# start optimization
curl -X POST http://localhost:8000/api/optimize \
  -H "Content-Type: application/json" \
  -d '{"job_id":"job_001","top_module":"deep_chain_original","max_candidates":20}'

# poll until COMPLETED
curl http://localhost:8000/api/job/job_001/status

# final results
curl http://localhost:8000/api/job/job_001/results
```

## Frontend

The React app lives in `../frontend`. The Vite dev server proxies `/api` to the
backend (`frontend/vite.config.js` → `http://localhost:8000`), so:

```bash
cd ../frontend
npm install
npm run dev          # http://localhost:5173  (talks to the backend on :8000)
```

## Tests

```bash
cd backend
python -m pytest tests -q
```

The suite covers RTL top-module detection, Yosys/OpenSTA report parsing
(reference logs in `../reports`), candidate generation, scoring, the DSE
search loop, the job manager, and the full HTTP flow with a fake evaluator
and fake OpenROAD — no hardware required.

## Architecture

```
app/
  main.py                 FastAPI app, routers, CORS
  config.py               frozen dataclass Settings (.env / env vars)
  schemas.py              HTTP request/response models
  models.py               domain models (PPAMetrics, CandidateRecord, ...)
  api/                    upload.py · jobs.py · results.py
  storage/store.py        JobStore — file-backed JSON persistence per job
  services/
    execution.py          WSL/native command runner, tool availability probe
    rtl_utils.py          module/top detection, whitespace normalization
    candidate_generator.py benchmark + RTL transform (pipelining) generators
    functional_validator.py structural + iverilog validation
    hardware_runner.py    evaluate_design.sh wrapper → HardwareEvaluation
    ppa_parser.py         Yosys/OpenSTA log parsing → PPAMetrics
    scorer.py             objective-aware candidate ranking
    search_engine.py      generation loop, dedup, best-feasible tracking
    openroad_runner.py    OpenROAD on the final selected candidate
    job_manager.py        background-thread pipeline orchestrator
```

Design decisions:

- **Coarse-to-fine**: OpenROAD is excluded from candidate exploration; only
  the final best feasible candidate is physically validated.
- **Deterministic storage**: each job is an isolated JSON-file workspace
  (`backend/jobs/job_XXX/`), so state survives restarts and is easy to inspect.
- **WSL/CRLF handling**: job-local copies of the VLSI scripts are
  LF-normalized before execution because WSL bash fails on CRLF line endings.
- **Never invents metrics**: all PPA values come from parsed Yosys/OpenSTA
  reports; anything missing is reported, not guessed.
