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
