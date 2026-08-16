"""Lightweight Verilog module/port introspection.

This is a *structural* parser only — enough to discover module names, ports and
widths for top-module detection and structural functional checks. It is NOT a
full Verilog parser (Yosys remains the authority for real RTL correctness).
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from pathlib import Path

_MODULE_RE = re.compile(
    r"\bmodule\s+([A-Za-z_][A-Za-z0-9_$]*)\s*"
    r"(?:#\s*\((?P<params>.*?)\)\s*)?"
    r"\((?P<ports>.*?)\)\s*;",
    re.S,
)

_PORT_DIR_RE = re.compile(
    r"\b(input|output|inout)\b(?P<rest>[^;]*?)(?P<name>[A-Za-z_][A-Za-z0-9_$]*)\s*(?:,|\)|$)",
    re.S,
)

_WIDTH_RE = re.compile(r"\[\s*([A-Za-z0-9_$]+)\s*:\s*([A-Za-z0-9_$]+)\s*\]")


@dataclass
class RTLModule:
    name: str
    ports: dict[str, "PortInfo"] = field(default_factory=dict)

    @property
    def port_names(self) -> list[str]:
        return list(self.ports.keys())

    @property
    def input_names(self) -> list[str]:
        return [n for n, p in self.ports.items() if p.direction == "input"]

    @property
    def output_names(self) -> list[str]:
        return [n for n, p in self.ports.items() if p.direction == "output"]


@dataclass
class PortInfo:
    name: str
    direction: str
    width: int = 1

    @property
    def range_expression(self) -> str | None:
        return None


class RTLParseError(ValueError):
    pass


def strip_comments(text: str) -> str:
    # strip block comments
    text = re.sub(r"/\*.*?\*/", "", text, flags=re.S)
    # strip line comments (preserving content inside strings is not needed here)
    text = re.sub(r"//[^\n]*", "", text)
    return text


def find_modules(text: str) -> list[RTLModule]:
    clean = strip_comments(text)
    modules: list[RTLModule] = []
    for m in _MODULE_RE.finditer(clean):
        name = m.group(1)
        ports_text = m.group("ports") or ""
        ports: dict[str, PortInfo] = {}
        # match port direction declarations
        for pm in _PORT_DIR_RE.finditer(ports_text):
            direction = pm.group(1)
            body = pm.group("rest") or ""
            pname = pm.group("name")
            width = 1
            wm = _WIDTH_RE.search(body)
            if wm:
                try:
                    width = abs(int(wm.group(1)) - int(wm.group(2))) + 1
                except ValueError:
                    width = None  # parameterized width
            if width is None:
                width = 1
            ports[pname] = PortInfo(name=pname, direction=direction, width=width)
        modules.append(RTLModule(name=name, ports=ports))
    return modules


def top_module_candidates(text: str) -> list[str]:
    """Return module names ordered most-likely-top first.

    Heuristic: modules that are never instantiated by another module are
    candidates for the top. If there is only one module it is the top.
    """
    modules = find_modules(text)
    if not modules:
        return []
    names = [m.name for m in modules]
    # strip every module header so that ``module foo(...)`` never matches its
    # own instantiation pattern; instantiations can only appear in module bodies
    clean = re.sub(
        r"\bmodule\s+[A-Za-z_][A-Za-z0-9_$]*\b[^;]*;",
        "",
        strip_comments(text),
    )
    instantiated: set[str] = set()
    for other in names:
        # instantiation pattern: ``<module_type> <instance_name> (#(params) | (ports)``
        if re.search(rf"\b{re.escape(other)}\s+\w+\s*(?:#\s*\(|\()", clean):
            instantiated.add(other)
    tops = [n for n in names if n not in instantiated]
    return tops or names


def extract_module_body(text: str, module_name: str) -> str | None:
    """Return the text of a single module body (best-effort brace matching)."""
    clean = strip_comments(text)
    # find the header
    m = re.search(
        rf"\bmodule\s+{re.escape(module_name)}\b[^;]*;", clean, flags=re.S
    )
    if not m:
        return None
    start = m.end()
    depth = 0
    i = start
    while i < len(clean):
        ch = clean[i]
        if ch == "{":
            depth += 1
        elif ch == "}":
            depth -= 1
        elif ch == ";" and depth == 0:
            break
        i += 1
    return clean[start:i]


def detect_top_module(rtl_text: str) -> str | None:
    """Best-effort top module detection; returns None when ambiguous/missing."""
    tops = top_module_candidates(rtl_text)
    if len(tops) == 1:
        return tops[0]
    return None


def module_by_name(rtl_text: str, name: str) -> RTLModule | None:
    for mod in find_modules(rtl_text):
        if mod.name == name:
            return mod
    return None


def validate_rtl_file(path: Path) -> list[str]:
    """Basic sanity: the file must contain at least one module declaration."""
    text = path.read_text(encoding="utf-8", errors="replace")
    modules = find_modules(text)
    return [m.name for m in modules]
