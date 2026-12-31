"""theme_contrast reports failing atelier themes and stays quiet otherwise."""
from __future__ import annotations

import io
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

import pytest

PLUGIN = Path(__file__).resolve().parents[2]
PAPER = PLUGIN / "skills/foundations/assets/themes/paper.css"
pytestmark = pytest.mark.skipif(shutil.which("node") is None, reason="check-theme.mjs needs node")


FAILING = PAPER.read_text().replace("--ink-3: oklch(50% 0.02 60)", "--ink-3: #c8c8c8")


def run_hook(event: dict, hook: Path = PLUGIN / "hooks/theme_contrast.py", env: dict | None = None) -> str:
    result = subprocess.run([sys.executable, str(hook)], input=json.dumps(event), env=env,
                            capture_output=True, text=True, timeout=60, check=False)
    assert result.returncode == 0, result.stderr
    return result.stdout


@pytest.fixture
def edit(tmp_path):
    def send(css: str, name: str = "theme.css", **kwargs) -> str:
        path = tmp_path / name
        path.write_text(css)
        return run_hook({"hook_event_name": "PostToolUse", "tool_name": "Write", "tool_input": {"file_path": str(path)}}, **kwargs)
    return send


def test_passing_theme_is_silent(edit):
    assert edit(PAPER.read_text()) == ""


def test_failing_pair_is_named(edit):
    assert "--ink-3 on --bg" in json.loads(edit(FAILING))["hookSpecificOutput"]["additionalContext"]


OVERRIDES = {"radius": '[data-theme="paper"] { --radius-control: 4px; }', "accent": '[data-theme="paper"] { --accent: #f00; }'}


@pytest.mark.parametrize("override", OVERRIDES.values(), ids=OVERRIDES.keys())
@pytest.mark.parametrize("layout", ["{theme}\n{override}", "{override}\n{theme}"], ids=["override-last", "override-first"])
def test_an_override_beside_the_theme_hides_no_failure(edit, layout, override):
    css = layout.format(theme=FAILING, override=override)
    assert "--ink-3 on --bg" in json.loads(edit(css))["hookSpecificOutput"]["additionalContext"]


def test_a_passing_theme_with_an_override_is_silent(edit):
    assert edit(PAPER.read_text() + OVERRIDES["radius"]) == ""


def test_unmeasurable_brand_mapping_says_why(edit):
    css = PAPER.read_text().replace("--ink: oklch(22% 0.02 60)", "--ink: var(--foreground)")
    assert "can be measured" in json.loads(edit(css))["hookSpecificOutput"]["additionalContext"]


def test_an_unmeasurable_theme_beside_an_accent_override_gets_only_its_own_advice(edit):
    css = PAPER.read_text().replace("--ink: oklch(22% 0.02 60)", "--ink: var(--foreground)") + OVERRIDES["accent"]
    note = json.loads(edit(css))["hookSpecificOutput"]["additionalContext"]
    assert "can be measured" in note
    assert "sets all contract colors" not in note


@pytest.mark.parametrize("css", ['.a { color: red; }', '[data-theme="x"] { --accent: #f00; }',
                                 '[data-theme="x"] { --bg: #fff; --ink: #000; }'],
                         ids=["plain-css", "partial-override", "partial-with-bg-and-ink"])
def test_other_css_is_silent(edit, css):
    assert edit(css) == ""


def test_theme_quoted_in_another_file_type_is_silent(edit):
    assert edit(FAILING, name="notes.md") == ""


def test_event_without_tool_input_is_silent():
    assert run_hook({"hook_event_name": "PostToolUse"}) == ""


def test_missing_node_is_silent(edit, tmp_path):
    assert edit(FAILING, env={**os.environ, "PATH": str(tmp_path)}) == ""


def test_missing_checker_is_silent(edit, tmp_path):
    hook = tmp_path / "plugin/hooks/theme_contrast.py"
    hook.parent.mkdir(parents=True)
    shutil.copy(PLUGIN / "hooks/theme_contrast.py", hook)
    assert edit(FAILING, hook=hook) == ""


@pytest.mark.parametrize("css", ['[data-theme="x"]{ --bg:var(--b);--ink:#000;}', '[data-theme="x"] {--bg:var(--b);--ink:#000;}'],
                         ids=["no-space-before-brace", "no-space-after-brace"])
def test_minified_theme_is_checked(edit, css):
    assert "can be measured" in json.loads(edit(css))["hookSpecificOutput"]["additionalContext"]


def test_checker_timeout_is_silent(tmp_path, monkeypatch, capsys):
    monkeypatch.syspath_prepend(str(PLUGIN / "hooks"))
    import theme_contrast

    def time_out(*args, **kwargs):
        raise subprocess.TimeoutExpired("node", 20)
    path = tmp_path / "theme.css"
    path.write_text(FAILING)
    monkeypatch.setattr(theme_contrast.subprocess, "run", time_out)
    monkeypatch.setattr(sys, "stdin", io.StringIO(json.dumps({"tool_input": {"file_path": str(path)}})))
    assert theme_contrast.main() == 0
    assert capsys.readouterr().out == ""
