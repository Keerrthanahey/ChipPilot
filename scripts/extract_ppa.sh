#!/bin/bash
YOSYS_LOG="$1"
STA_LOG="$2"
AREA=$(grep -i "Chip area" "$YOSYS_LOG" | awk '{print $NF}')
SLACK=$(grep -i "slack (MET)" "$STA_LOG" | tail -1 | awk '{print $1}')
echo "$AREA,$SLACK"
