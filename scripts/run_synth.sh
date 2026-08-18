#!/bin/bash
set -e

RTL="$1"
TOP="$2"
NETLIST="$3"

if [ -z "$RTL" ] || [ -z "$TOP" ] || [ -z "$NETLIST" ]; then
    echo "Usage: ./scripts/run_synth.sh <rtl> <top> <netlist>" >&2
    exit 1
fi

if [ ! -f "$RTL" ]; then
    echo "ERROR: RTL file '$RTL' not found." >&2
    exit 1
fi

if [ -z "$LIB" ]; then
    echo "ERROR: LIB environment variable is not set." >&2
    exit 1
fi

echo "========================================"
echo "Running Yosys synthesis"
echo "TOP      = $TOP"
echo "RTL      = $RTL"
echo "NETLIST  = $NETLIST"
echo "LIB      = $LIB"
echo "========================================"

mkdir -p reports

yosys -p "read_verilog $RTL; hierarchy -top $TOP; proc; opt; memory; opt; techmap; opt; dfflibmap -liberty $LIB; abc -liberty $LIB; clean; stat -liberty $LIB; write_verilog -noattr $NETLIST" | tee "reports/${TOP}_yosys.log"
