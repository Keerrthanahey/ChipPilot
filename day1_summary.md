# ChipPilot — Day 1 EDA Summary

## EDA Flow

Verilog RTL → Yosys synthesis → Sky130 HD cell mapping → OpenSTA timing analysis

## Technology

- Technology: Sky130 HD
- Library: sky130_fd_sc_hd__tt_025C_1v80.lib
- Clock constraint: 10 ns
- Synthesis: Yosys 0.60
- Timing: OpenSTA

## Baseline Designs

| Design | Area | Critical Path | WNS | TNS | Status |
|---|---:|---:|---:|---:|---|
| ALU | 5406.44 | 6.226 ns | 0 ns | 0 ns | PASS |
| FIFO | 21036.43 | 6.057 ns | 0 ns | 0 ns | PASS |
| MAC | 19487.44 | 8.840 ns | 0 ns | 0 ns | PASS |
| Deep Chain Original | 4076.41 | 12.344 ns | -2.462 ns | -9.68 ns | FAIL |
| Deep Chain Pipelined | 5391.42 | 6.009 ns | +3.869 ns | 0 ns | PASS |

## Hero Optimization

The deep arithmetic chain was pipelined to reduce combinational logic depth.

- Critical path: 12.344 ns → 6.009 ns
- Critical-path reduction: 51.3%
- WNS: -2.462 ns → +3.869 ns
- Timing: FAIL → PASS
- Area: 4076.41 → 5391.42
- Area increase: 32.3%

## Day-1 Conclusion

The complete RTL-to-synthesis-to-timing flow is operational. Real EDA measurements demonstrate a measurable timing-versus-area trade-off suitable for the ChipPilot AI optimization demonstration.
