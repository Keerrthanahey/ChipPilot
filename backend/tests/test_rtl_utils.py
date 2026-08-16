"""Tests for module/port introspection and top-module detection."""

import sys
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(REPO / "backend"))

from app.services.rtl_utils import (  # noqa: E402
    detect_top_module,
    find_modules,
    module_by_name,
)


def test_find_modules_deep_chain():
    text = (REPO / "rtl" / "deep_chain_original.v").read_text()
    mods = find_modules(text)
    assert len(mods) == 1
    assert mods[0].name == "deep_chain_original"
    assert set(mods[0].ports) == {"clk", "a", "b", "c", "d", "e", "f", "y"}
    assert mods[0].ports["a"].direction == "input"
    assert mods[0].ports["a"].width == 32
    assert mods[0].ports["y"].direction == "output"


def test_detect_top_single_module():
    text = (REPO / "rtl" / "deep_chain_original.v").read_text()
    assert detect_top_module(text) == "deep_chain_original"


def test_detect_top_hierarchy():
    text = """
    module top(a, b, y);
      input a, b;
      output y;
      sub u(.a(a), .b(b), .y(y));
    endmodule
    module sub(a, b, y);
      input a, b;
      output y;
    endmodule
    """
    assert detect_top_module(text) == "top"


def test_detect_top_empty():
    assert detect_top_module("") is None
    assert detect_top_module("module only_started(") is None


def test_module_by_name():
    text = (REPO / "rtl" / "deep_chain_original.v").read_text()
    m = module_by_name(text, "deep_chain_original")
    assert m is not None
    assert module_by_name(text, "nope") is None
