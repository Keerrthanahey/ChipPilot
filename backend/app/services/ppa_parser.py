"""PPA parser for the raw Yosys + OpenSTA reports.

Reads exactly the artifacts the existing VLSI flow produces:

* ``<top>_yosys.log``  -> area, cell counts, sequential area
* ``<top>_sta.log``    -> WNS, TNS, worst slack, worst path

Two-tier parsing:
  1. CHIPPILOT_* markers (preferred, structured key=value output from TCL)
  2. Standard regex fallback (generic OpenSTA report parsing)

Only values that are genuinely present in the reports are returned; nothing is
invented. Raw logs are always preserved on disk for auditing.
"""

from __future__ import annotations

import re
from pathlib import Path
from typing import Optional

from ..models import PPAMetrics, WorstPath

# --------------------------------------------------------------------------- yosys


_YOSYS_AREA_RE = re.compile(r"Chip area for module\s+'\\([\w$]+)'\s*:\s*([\d.eE+\-]+)")
_YOSYS_CELLS_RE = re.compile(r"^\s*(\d+)\s+[\d.eE+\-]+\s+cells\s*$", re.M)
_YOSYS_SEQ_AREA_RE = re.compile(r"of which used for sequential elements:\s*([\d.eE+\-]+)\s*\(([\d.eE+\-]+)%\)")
_YOSYS_STAT_ROW_RE = re.compile(r"^\s+(\d+)\s+[\d.eE+\-]+\s+(.+?)\s*$", re.M)

# summary rows in yosys ``stat`` output that are not library cells
_CELL_SUMMARY_TYPES = {"wires", "wire bits", "public wires", "public wire bits", "ports", "port bits", "cells"}

# cell types considered sequential (sky130 HD naming)
_SEQUENTIAL_PREFIXES = (
    "df",
    "edf",
    "sdf",
    "sedf",
    "dl",
    "sdl",
    "edlx",
)


def _leaf_cell_type(cell_type: str) -> str:
    """Extract the leaf cell type from a fully-qualified library cell name.

    e.g. ``sky130_fd_sc_hd__dfxtp_1`` -> ``dfxtp``, ``_$_DFF_P_`` -> ``dffp``.
    """
    m = re.search(r"_([A-Za-z0-9]+)_\d+$", cell_type)
    if m:
        return m.group(1)
    return cell_type.strip("$_ ")


def _is_sequential_cell(cell_type: str) -> bool:
    return _leaf_cell_type(cell_type).lower().startswith(_SEQUENTIAL_PREFIXES)


def parse_yosys_log(log_path: Path) -> dict:
    text = log_path.read_text(encoding="utf-8", errors="replace") if log_path.exists() else ""

    area = None
    m = _YOSYS_AREA_RE.search(text)
    if m:
        area = round(float(m.group(2)), 6)

    cells = None
    m = _YOSYS_CELLS_RE.search(text)
    if m:
        cells = int(m.group(1))

    sequential_area = None
    sequential_area_percent = None
    m = _YOSYS_SEQ_AREA_RE.search(text)
    if m:
        sequential_area = round(float(m.group(1)), 6)
        sequential_area_percent = round(float(m.group(2)), 4)

    # classify cells from the per-cell stat table
    sequential_cells = 0
    combinational_cells = 0
    for count_s, cell_type in _YOSYS_STAT_ROW_RE.findall(text):
        cell_type = cell_type.strip()
        if cell_type in _CELL_SUMMARY_TYPES:
            continue
        count = int(count_s)
        if _is_sequential_cell(cell_type):
            sequential_cells += count
        else:
            combinational_cells += count

    return {
        "area": area,
        "cells": cells,
        "combinational_cells": combinational_cells or None,
        "sequential_cells": sequential_cells or None,
        "sequential_area": sequential_area,
        "sequential_area_percent": sequential_area_percent,
    }


# --------------------------------------------------------------------------- sta - CHIPPILOT markers

_CHIPPILOT_STARTPOINT_RE = re.compile(r"^CHIPPILOT_WORST_PATH_STARTPOINT=(.+)$", re.M)
_CHIPPILOT_ENDPOINT_RE = re.compile(r"^CHIPPILOT_WORST_PATH_ENDPOINT=(.+)$", re.M)
_CHIPPILOT_ARRIVAL_RE = re.compile(r"^CHIPPILOT_WORST_PATH_ARRIVAL=([\d.eE+\-]+)$", re.M)
_CHIPPILOT_REQUIRED_RE = re.compile(r"^CHIPPILOT_WORST_PATH_REQUIRED=([\d.eE+\-]+)$", re.M)
_CHIPPILOT_DELAY_RE = re.compile(r"^CHIPPILOT_WORST_PATH_DELAY=([\d.eE+\-]+)$", re.M)
_CHIPPILOT_SLACK_RE = re.compile(r"^CHIPPILOT_WORST_PATH_SLACK=([\d.eE+\-]+)$", re.M)


def _parse_chipilot_markers(text: str) -> dict:
    """Extract structured data from CHIPPILOT_* key=value markers."""
    result: dict = {}
    m = _CHIPPILOT_STARTPOINT_RE.search(text)
    if m:
        result["startpoint"] = m.group(1).strip()
    m = _CHIPPILOT_ENDPOINT_RE.search(text)
    if m:
        result["endpoint"] = m.group(1).strip()
    m = _CHIPPILOT_ARRIVAL_RE.search(text)
    if m:
        result["arrival_time"] = round(float(m.group(1)), 6)
    m = _CHIPPILOT_REQUIRED_RE.search(text)
    if m:
        result["required_time"] = round(float(m.group(1)), 6)
    m = _CHIPPILOT_DELAY_RE.search(text)
    if m:
        result["delay"] = round(float(m.group(1)), 6)
    m = _CHIPPILOT_SLACK_RE.search(text)
    if m:
        result["slack"] = round(float(m.group(1)), 6)
    return result


# --------------------------------------------------------------------------- sta - standard regex fallback

_SLACK_RE = re.compile(r"^\s*([\d.eE+\-]+)\s+slack\s+\((MET|VIOLATED)\)\s*$", re.M)
_WNS_RE = re.compile(r"wns\s+(max|min)\s+([\d.eE+\-]+)")
_TNS_RE = re.compile(r"tns\s+(max|min)\s+([\d.eE+\-]+)")
_STARTPOINT_RE = re.compile(r"Startpoint:\s+(\S+)")
_ENDPOINT_RE = re.compile(r"Endpoint:\s+(\S+)")
_ARRIVAL_RE = re.compile(r"^\s*([\d.eE+\-]+)\s+data arrival time\s*$", re.M)
_REQUIRED_RE = re.compile(r"^\s*([\d.eE+\-]+)\s+data required time\s*$", re.M)


def parse_sta_log(log_path: Path) -> dict:
    text = log_path.read_text(encoding="utf-8", errors="replace") if log_path.exists() else ""

    wns = None
    tns = None
    m = _WNS_RE.search(text)
    if m:
        wns = round(float(m.group(2)), 6)
    m = _TNS_RE.search(text)
    if m:
        tns = round(float(m.group(2)), 6)

    # worst slack = last slack line printed by report_checks
    worst_slack = None
    timing_met = None
    matches = list(_SLACK_RE.finditer(text))
    if matches:
        last = matches[-1]
        worst_slack = round(float(last.group(1)), 6)
        timing_met = last.group(2) == "MET"
        if timing_met and worst_slack is None:
            timing_met = False
    # fallback: derive from WNS when no slack line is found
    if timing_met is None and wns is not None:
        timing_met = wns >= 0

    # Try CHIPPILOT markers first (more reliable), then fall back to regex
    chipilot = _parse_chipilot_markers(text)

    # Build worst_path from markers or standard regex
    worst_path: dict = {}

    if chipilot:
        # CHIPPILOT markers take priority for path-specific data
        worst_path["startpoint"] = chipilot.get("startpoint")
        worst_path["endpoint"] = chipilot.get("endpoint")
        worst_path["arrival_time"] = chipilot.get("arrival_time")
        worst_path["required_time"] = chipilot.get("required_time")
        worst_path["delay"] = chipilot.get("delay")
        worst_path["slack"] = chipilot.get("slack")

        # Use marker slack for timing_met if available
        if "slack" in chipilot:
            worst_slack = chipilot["slack"]
            timing_met = chipilot["slack"] >= 0
    else:
        # Standard regex fallback
        startpoints = _STARTPOINT_RE.findall(text)
        endpoints = _ENDPOINT_RE.findall(text)
        arrivals = [round(float(v), 6) for v in _ARRIVAL_RE.findall(text)]
        requireds = [round(float(v), 6) for v in _REQUIRED_RE.findall(text)]
        worst_path["startpoint"] = startpoints[0] if startpoints else None
        worst_path["endpoint"] = endpoints[0] if endpoints else None
        worst_path["arrival_time"] = arrivals[0] if arrivals else None
        worst_path["required_time"] = requireds[0] if requireds else None
        worst_path["delay"] = arrivals[0] if arrivals else None
        worst_path["slack"] = worst_slack

    return {
        "wns": wns,
        "tns": tns,
        "worst_slack": worst_slack,
        "timing_met": timing_met,
        "worst_path": worst_path,
    }


# --------------------------------------------------------------------------- combined


def parse_ppa_from_logs(yosys_log: Path | None, sta_log: Path | None) -> tuple[PPAMetrics, WorstPath]:
    y = parse_yosys_log(yosys_log) if yosys_log else {}
    s = parse_sta_log(sta_log) if sta_log else {}
    worst_path_data = s.pop("worst_path", {})
    metrics = PPAMetrics(
        area=y.get("area"),
        cells=y.get("cells"),
        combinational_cells=y.get("combinational_cells"),
        sequential_cells=y.get("sequential_cells"),
        sequential_area=y.get("sequential_area"),
        sequential_area_percent=y.get("sequential_area_percent"),
        wns=s.get("wns"),
        tns=s.get("tns"),
        worst_slack=s.get("worst_slack"),
        critical_path=worst_path_data.get("arrival_time"),
        timing_met=s.get("timing_met"),
    )
    return metrics, WorstPath(**worst_path_data)


def parse_ppa_csv(csv_text: str) -> Optional[dict]:
    """Parse the 13-field CSV line produced by extract_ppa.sh."""
    for line in csv_text.strip().splitlines():
        line = line.strip()
        if not line or line.lower().startswith("design"):
            continue
        parts = line.split(",")
        if len(parts) >= 2:
            area = parts[0]
            slack = parts[1]
            try:
                result: dict = {
                    "area": float(area) if area and area != "null" else None,
                    "slack": float(slack) if slack and slack != "null" else None,
                }
                # Parse extended fields if available
                if len(parts) >= 7:
                    result["wns"] = float(parts[5]) if parts[5] and parts[5] != "null" else None
                    result["tns"] = float(parts[6]) if parts[6] and parts[6] != "null" else None
                if len(parts) >= 5:
                    result["cells"] = int(parts[2]) if parts[2] and parts[2] != "null" else None
                    result["seq_cells"] = int(parts[3]) if parts[3] and parts[3] != "null" else None
                    result["seq_area"] = float(parts[4]) if parts[4] and parts[4] != "null" else None
                return result
            except (ValueError, IndexError):
                continue
    return None
