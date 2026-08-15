#!/bin/bash

NETLIST="$1"
TOP="$2"
STA_SCRIPT="$3"
REPORT="$4"

if [ -z "$NETLIST" ] || [ -z "$TOP" ] || [ -z "$STA_SCRIPT" ] || [ -z "$REPORT" ]; then
    echo "Usage:"
    echo "./scripts/run_sta.sh <netlist> <top> <sta_script> <report>"
    exit 1
fi

if [ -z "$LIB" ]; then
    echo "ERROR: LIB environment variable is not set."
    exit 1
fi

export NETLIST="$NETLIST"
export TOP="$TOP"

echo "========================================"
echo "Running OpenSTA"
echo "TOP      = $TOP"
echo "NETLIST  = $NETLIST"
echo "LIB      = $LIB"
echo "STA      = $STA_SCRIPT"
echo "REPORT   = $REPORT"
echo "========================================"

sta -exit "$STA_SCRIPT" | tee "$REPORT"
