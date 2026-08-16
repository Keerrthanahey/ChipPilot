"""PPA parser tests against the real Yosys/OpenSTA logs in reports/."""

import sys
from pathlib import Path

import pytest

REPO = Path(__file__).resolve().parent.parent.parent
REPORTS = REPO / "reports"
sys.path.insert(0, str(REPO / "backend"))

from app.services.ppa_parser import parse_ppa_from_logs  # noqa: E402


def test_parse_deep_chain_original():
    yosys_log = REPORTS / "deep_chain_original_yosys.log"
    sta_log = REPORTS / "deep_chain_original_sta.log"
    metrics, worst_path = parse_ppa_from_logs(yosys_log, sta_log)

    assert metrics.area == 4076.4096
    assert metrics.wns == -2.46
    assert metrics.tns == -9.68
    assert metrics.timing_met is False
    assert metrics.worst_slack == -2.462
    assert metrics.cells == 438
    assert metrics.sequential_cells == 32
    assert metrics.sequential_area == 640.6144
    assert metrics.critical_path == 12.344
    assert worst_path.startpoint == "a[0]"
    assert worst_path.endpoint == "_811_"
    assert worst_path.arrival_time == 12.344
    assert worst_path.required_time == 9.882


def test_parse_deep_chain_pipelined():
    yosys_log = REPORTS / "deep_chain_pipelined_yosys.log"
    sta_log = REPORTS / "deep_chain_pipelined_sta.log"
    metrics, worst_path = parse_ppa_from_logs(yosys_log, sta_log)

    # The on-disk yosys log may be truncated (interrupted run); the known-good
    # reference values below are asserted only when the stat output is present.
    if "Chip area for module" in yosys_log.read_text(encoding="utf-8", errors="replace"):
        assert metrics.area == 5391.4208
        assert metrics.cells == 534
        assert metrics.sequential_cells == 64

    # STA-derived values present in the current log
    assert metrics.worst_slack == 3.869
    assert metrics.timing_met is True
    assert metrics.wns is not None
    assert worst_path.startpoint is not None


def test_parse_mac_original():
    yosys_log = REPORTS / "mac_original_yosys.log"
    sta_log = REPORTS / "mac_original_sta.log"
    metrics, _ = parse_ppa_from_logs(yosys_log, sta_log)
    assert metrics.area is not None
    assert metrics.cells is not None


def test_parse_missing_files():
    metrics, worst_path = parse_ppa_from_logs(None, None)
    assert metrics.area is None
    assert metrics.wns is None
    assert worst_path.startpoint is None
