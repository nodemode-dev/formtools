import stat

import pytest

NPM_SHIM = """@ECHO off
GOTO start
:find_dp0
SET dp0=%~dp0
EXIT /b
:start
SETLOCAL
CALL :find_dp0

IF EXIST "%dp0%\\node.exe" (
  SET "_prog=%dp0%\\node.exe"
) ELSE (
  SET "_prog=node"
  SET PATHEXT=%PATHEXT:;.JS;=;%
)

endLocal & goto #_undefined_# 2>NUL || title %COMSPEC% & "%_prog%"  "%dp0%\\node_modules\\@anthropic-ai\\claude-code\\cli.js" %*
"""
PROMPT = 'Rename the files in "Q1 & Q2" to dates, 100% done'
ENV = {"COMSPEC": "C:\\Windows\\system32\\cmd.exe", "PATH": ""}


def start(cmd, env=ENV):
    from app.services import agent_lookup

    return agent_lookup.start_argv(cmd, env, "win32")


@pytest.fixture
def npm_folder(tmp_path):
    folder = tmp_path / "npm"
    script = folder / "node_modules" / "@anthropic-ai" / "claude-code" / "cli.js"
    script.parent.mkdir(parents=True)
    script.write_text("console.log('stand-in')\n", encoding="utf-8")
    (folder / "claude.cmd").write_text(NPM_SHIM, encoding="utf-8")
    return folder, script


def test_an_npm_shim_with_node_beside_it_starts_node_directly_with_the_prompt_untouched(npm_folder):
    folder, script = npm_folder
    (folder / "node.exe").write_bytes(b"")
    argv = start([str(folder / "claude.cmd"), "--", PROMPT])
    assert argv == [str(folder / "node.exe"), str(script), "--", PROMPT]


def test_an_npm_shim_without_node_beside_it_starts_the_node_on_the_path(npm_folder, tmp_path):
    folder, script = npm_folder
    tools = tmp_path / "tools"
    tools.mkdir()
    node = tools / "node"
    node.write_text("#!/bin/sh\n", encoding="utf-8")
    node.chmod(node.stat().st_mode | stat.S_IXUSR)
    argv = start([str(folder / "claude.cmd"), "--", PROMPT], {**ENV, "PATH": str(tools)})
    assert argv == [str(node), str(script), "--", PROMPT]


def test_a_shim_that_names_an_exe_beside_it_starts_that_program(tmp_path):
    (tmp_path / "bin").mkdir()
    (tmp_path / "bin" / "agent.exe").write_bytes(b"")
    (tmp_path / "agent.cmd").write_text('@"%~dp0\\bin\\agent.exe" %*\r\n', encoding="utf-8")
    assert start([str(tmp_path / "agent.cmd"), "-p", "a&b"]) == [str(tmp_path / "bin" / "agent.exe"), "-p", "a&b"]


@pytest.fixture
def plain_bat(tmp_path):
    bat = tmp_path / "claude.bat"
    bat.write_text("@echo off\r\nrem nothing to read here\r\n", encoding="utf-8")
    return str(bat)


def test_an_unknown_batch_file_goes_through_the_interpreter_when_every_word_is_plain_text(plain_bat):
    words = [plain_bat, "--allowedTools", "a,b", "--", "Rename the files to dates"]
    assert start(words) == [ENV["COMSPEC"], "/c", *words]


SPECIALS = ["&", "|", "<", ">", "^", "(", ")", "!", "%", '"']
CONTROLS = ["\x00", "\n", "\r", "\t", "\x1b", "\x1f", "\x7f"]


@pytest.mark.parametrize("word", [f"a{ch}b" for ch in SPECIALS] + [f"Q1 {ch} Q2" for ch in SPECIALS] + ["%USERPROFILE%", PROMPT])
def test_an_unknown_batch_file_refuses_interpreter_characters_with_or_without_spaces(plain_bat, word):
    from app.services import agent_lookup

    with pytest.raises(agent_lookup.StartRefused) as refused:
        start([plain_bat, "--", word])
    assert "& | < > ^ ( ) ! %" in str(refused.value)
    assert "standard input or a file" in str(refused.value)
    assert isinstance(refused.value, OSError)


@pytest.mark.parametrize("ch", CONTROLS)
def test_an_unknown_batch_file_refuses_control_characters(plain_bat, ch):
    from app.services import agent_lookup

    with pytest.raises(agent_lookup.StartRefused) as refused:
        start([plain_bat, "--", f"one{ch}two"])
    assert "control characters" in str(refused.value)


@pytest.mark.parametrize("ch", SPECIALS)
def test_an_unknown_batch_file_refuses_interpreter_characters_in_an_option_value(plain_bat, ch):
    from app.services import agent_lookup

    with pytest.raises(agent_lookup.StartRefused):
        start([plain_bat, f"--allowedTools=a{ch}b"])


def test_an_npm_shim_passes_interpreter_characters_unchanged_because_no_interpreter_runs(npm_folder):
    folder, script = npm_folder
    (folder / "node.exe").write_bytes(b"")
    words = [f"x{ch}y" for ch in SPECIALS] + ["line one\nline two"]
    argv = start([str(folder / "claude.cmd"), "--", *words])
    assert argv == [str(folder / "node.exe"), str(script), "--", *words]
    assert ENV["COMSPEC"] not in argv


def test_a_program_that_is_not_a_batch_file_is_started_as_given_on_windows():
    assert start(["C:\\Tools\\claude.exe", "--", PROMPT]) == ["C:\\Tools\\claude.exe", "--", PROMPT]


@pytest.fixture
def spaced_bat(tmp_path):
    folder = tmp_path / "Program Files"
    folder.mkdir()
    bat = folder / "claude.bat"
    bat.write_text("@echo off\r\n", encoding="utf-8")
    return str(bat)


def test_a_batch_file_in_a_folder_with_spaces_runs_when_the_other_words_are_plain(spaced_bat):
    words = [spaced_bat, "--allowedTools", "a,b"]
    assert start(words) == [ENV["COMSPEC"], "/c", *words]


@pytest.mark.parametrize("word", ["Q1 & Q2", "a&b", "x (draft)", "two words"])
def test_a_batch_file_in_a_folder_with_spaces_refuses_operators_and_other_words_with_spaces(spaced_bat, word):
    from app.services import agent_lookup

    with pytest.raises(agent_lookup.StartRefused):
        start([spaced_bat, "--", word])


def test_an_npm_shim_whose_node_on_the_path_is_a_batch_file_goes_through_the_checked_interpreter(npm_folder, tmp_path, monkeypatch):
    from app.services import agent_lookup

    folder, _ = npm_folder
    node = tmp_path / "node.cmd"
    node.write_text("@echo off\r\n", encoding="utf-8")
    monkeypatch.setattr(agent_lookup.shutil, "which", lambda name, path=None: str(node))
    shim = str(folder / "claude.cmd")
    assert start([shim, "--version"]) == [ENV["COMSPEC"], "/c", shim, "--version"]
