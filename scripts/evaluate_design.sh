#!/bin/bash
set -e
RTL="$1"
TOP="$2"
NETLIST="reports/${TOP}_netlist.v"
YOSYS_LOG="reports/${TOP}_yosys.log"
STA_LOG="reports/${TOP}_sta.log"
./scripts/run_synth.sh "$RTL" "$TOP" "$NETLIST"
./scripts/run_sta.sh "$NETLIST" "$TOP" scripts/datapath_sta.tcl "$STA_LOG"
./scripts/extract_ppa.sh "$YOSYS_LOG" "$STA_LOG"
