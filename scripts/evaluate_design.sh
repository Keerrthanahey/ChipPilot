#!/bin/bash
set -e

RTL="$1"
TOP="$2"
STA_SCRIPT="${3:-scripts/generic_sta.tcl}"

if [ -z "$RTL" ] || [ -z "$TOP" ]; then
    echo "Usage: ./scripts/evaluate_design.sh <rtl> <top> [sta_script]" >&2
    echo "  sta_script defaults to scripts/generic_sta.tcl" >&2
    exit 1
fi

if [ ! -f "$RTL" ]; then
    echo "ERROR: RTL file '$RTL' not found." >&2
    exit 1
fi

if [ ! -f "$STA_SCRIPT" ]; then
    echo "ERROR: STA script '$STA_SCRIPT' not found." >&2
    exit 1
fi

# ------------------------------------------------------------
# File paths
# ------------------------------------------------------------
NETLIST="reports/${TOP}_netlist.v"
YOSYS_LOG="reports/${TOP}_yosys.log"
STA_LOG="reports/${TOP}_sta.log"
PPA_JSON="reports/${TOP}_ppa.json"

mkdir -p reports

# ------------------------------------------------------------
# Header
# ------------------------------------------------------------
echo "========================================"
echo "ChipPilot EDA Evaluator"
echo "========================================"
echo "RTL  : $RTL"
echo "TOP  : $TOP"
echo "STA  : $STA_SCRIPT"
echo ""

# ------------------------------------------------------------
# 1. Yosys synthesis
# ------------------------------------------------------------
echo "[1/3] Running Yosys synthesis..."
./scripts/run_synth.sh "$RTL" "$TOP" "$NETLIST"

# ------------------------------------------------------------
# 2. OpenSTA
# ------------------------------------------------------------
echo ""
echo "[2/3] Running OpenSTA..."
./scripts/run_sta.sh "$NETLIST" "$TOP" "$STA_SCRIPT" "$STA_LOG"

# ------------------------------------------------------------
# 3. Extract PPA
# ------------------------------------------------------------
echo ""
echo "[3/3] Extracting PPA..."
PPA=$(./scripts/extract_ppa.sh "$YOSYS_LOG" "$STA_LOG")

# ------------------------------------------------------------
# Parse CSV fields
# ------------------------------------------------------------

IFS=',' read -r \
    AREA \
    CELLS \
    COMB_CELLS \
    SEQ_CELLS \
    SEQ_AREA \
    WNS \
    TNS \
    WORST_STARTPOINT \
    WORST_ENDPOINT \
    DELAY \
    REQUIRED \
    ARRIVAL \
    WORST_SLACK <<< "$PPA"

# Convert empty values to null
[ -z "$AREA" ] && AREA="null"
[ -z "$CELLS" ] && CELLS="null"
[ -z "$COMB_CELLS" ] && COMB_CELLS="null"
[ -z "$SEQ_CELLS" ] && SEQ_CELLS="null"
[ -z "$SEQ_AREA" ] && SEQ_AREA="null"
[ -z "$WNS" ] && WNS="null"
[ -z "$TNS" ] && TNS="null"
[ -z "$WORST_STARTPOINT" ] && WORST_STARTPOINT="null"
[ -z "$WORST_ENDPOINT" ] && WORST_ENDPOINT="null"
[ -z "$DELAY" ] && DELAY="null"
[ -z "$REQUIRED" ] && REQUIRED="null"
[ -z "$ARRIVAL" ] && ARRIVAL="null"
[ -z "$WORST_SLACK" ] && WORST_SLACK="null"

# ------------------------------------------------------------
# Determine timing status
# ------------------------------------------------------------
TIMING_MET=false
if [ "$WORST_SLACK" != "null" ]; then
    if awk "BEGIN {exit !($WORST_SLACK >= 0)}"; then
        TIMING_MET=true
    fi
elif [ "$WNS" != "null" ]; then
    if awk "BEGIN {exit !($WNS >= 0)}"; then
        TIMING_MET=true
    fi
fi

# ------------------------------------------------------------
# Create JSON
# ------------------------------------------------------------
cat > "$PPA_JSON" <<JSON
{
  "design": "$TOP",
  "rtl": "$RTL",

  "area": $AREA,

  "cells": $CELLS,
  "combinational_cells": $COMB_CELLS,
  "sequential_cells": $SEQ_CELLS,
  "sequential_area": $SEQ_AREA,

  "wns": $WNS,
  "tns": $TNS,

  "worst_slack": $WORST_SLACK,

  "timing_met": $TIMING_MET,

  "worst_path": {
    "startpoint": "$WORST_STARTPOINT",
    "endpoint": "$WORST_ENDPOINT",
    "delay": $DELAY,
    "required_time": $REQUIRED,
    "arrival_time": $ARRIVAL
  }
}
JSON

# ------------------------------------------------------------
# Print result
# ------------------------------------------------------------
echo ""
echo "========================================"
echo "ChipPilot PPA"
echo "========================================"
cat "$PPA_JSON"
echo ""
echo "========================================"
echo "PPA JSON: $PPA_JSON"
