# ChipPilot

## AI-Assisted RTL Design Space Exploration for PPA Optimization

ChipPilot is a hardware design-space exploration framework that investigates how RTL-level transformations can improve **Power, Performance, and Area (PPA)**.

The project combines:

- RTL design
- Logic synthesis
- Static Timing Analysis (STA)
- RTL optimization
- Machine-readable hardware metrics
- AI/ML-based optimization

The long-term goal is to build a system where an AI/optimization algorithm can propose RTL transformations, evaluate them through an ASIC synthesis flow, and learn which transformations provide the best PPA trade-offs.

---

# Project Architecture

```text
                    ┌──────────────────────┐
                    │      RTL Design      │
                    │  Verilog Benchmark   │
                    └──────────┬───────────┘
                               │
                               ▼
                    ┌──────────────────────┐
                    │    RTL Optimizer     │
                    │   AI / Search Agent  │
                    └──────────┬───────────┘
                               │
                       Optimized RTL
                               │
                               ▼
                    ┌──────────────────────┐
                    │   Yosys Synthesis    │
                    │   RTL → Gate Netlist │
                    └──────────┬───────────┘
                               │
                               ▼
                    ┌──────────────────────┐
                    │    OpenSTA Timing    │
                    │   Delay / Slack      │
                    └──────────┬───────────┘
                               │
                               ▼
                    ┌──────────────────────┐
                    │   PPA Measurements   │
                    │ Area / Timing / Power│
                    └──────────┬───────────┘
                               │
                               ▼
                    ┌──────────────────────┐
                    │ Optimization Reward  │
                    │   / Search Feedback  │
                    └──────────────────────┘

---

## Repository layout

```text
ChipPilot/
├── rtl/                 Verilog benchmark designs (input RTL)
├── rtl_optimized/       Optimized / candidate RTL variants
├── reports/             Raw Yosys + OpenSTA reference logs
├── scripts/             VLSI team evaluation flow (evaluate_design.sh,
│                        extract_ppa.sh, STA scripts)
├── backend/             FastAPI orchestration layer (DSE pipeline, API)
│   ├── app/             config, models, services, API routers
│   └── tests/           pytest suite (fake evaluator — runs offline)
└── frontend/            React + Vite web UI (uploads, DSE, results)
```

## Backend (FastAPI)

The backend orchestrates the full pipeline: baseline PPA → RTL candidate
generation → functional validation → Yosys synthesis → OpenSTA timing → DSE
selection → OpenROAD on the final candidate only. It wraps the VLSI team's
`scripts/evaluate_design.sh` flow and never invents PPA numbers.

```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

Docs (configuration, hardware-tool prerequisites, full API reference):
**[backend/README.md](backend/README.md)**. Interactive API docs at
`http://localhost:8000/docs`.

## Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev          # http://localhost:5173, proxies /api to the backend on :8000
```

The UI covers upload → configuration → DSE optimization (live progress) →
RTL results → physical-design results. The Vite dev server proxies `/api`
requests to the FastAPI backend.

## Running on a machine with the hardware tools

1. Install `yosys`, `openroad`, `sta` and a `.lib` inside WSL (or natively).
2. Set `LIB_PATH` (and optionally `OPENROAD_SCRIPT`) in `backend/.env`.
3. Verify with `GET /api/system/status` — it reports WSL/tool/library state.
4. Run tests with the fake evaluator for a full offline pipeline check:
   `cd backend && python -m pytest tests -q`.

