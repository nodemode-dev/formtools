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

    with pytest.raises(agent_lookup.CommandLineRefused) as refused:
        start([plain_bat, "--", word])
    assert "& | < > ^ ( ) ! %" in str(refused.value)
    assert "standard input or a file" in str(refused.value)
    assert isinstance(refused.value, OSError)


@pytest.mark.parametrize("ch", CONTROLS)
def test_an_unknown_batch_file_refuses_control_characters(plain_bat, ch):
    from app.services import agent_lookup

    with pytest.raises(agent_lookup.CommandLineRefused) as refused:
        start([plain_bat, "--", f"one{ch}two"])
    assert "control character" in str(refused.value)


@pytest.mark.parametrize("ch", SPECIALS)
def test_an_unknown_batch_file_refuses_interpreter_characters_in_an_option_value(plain_bat, ch):
    from app.services import agent_lookup

    with pytest.raises(agent_lookup.CommandLineRefused):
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

    with pytest.raises(agent_lookup.CommandLineRefused):
        start([spaced_bat, "--", word])


def test_an_npm_shim_whose_node_on_the_path_is_a_batch_file_goes_through_the_checked_interpreter(npm_folder, tmp_path, monkeypatch):
    from app.services import agent_lookup

    folder, _ = npm_folder
    node = tmp_path / "node.cmd"
    node.write_text("@echo off\r\n", encoding="utf-8")
    monkeypatch.setattr(agent_lookup.shutil, "which", lambda name, path=None: str(node))
    shim = str(folder / "claude.cmd")
    assert start([shim, "--version"]) == [ENV["COMSPEC"], "/c", shim, "--version"]


@pytest.mark.parametrize("name", ["claude.CMD", "claude.Cmd", "claude.cmd.", "claude.cmd ", "claude.cmd. ."])
def test_an_npm_shim_in_any_letter_case_or_with_trailing_dots_or_spaces_starts_node_directly(tmp_path, name):
    script = tmp_path / "node_modules" / "@anthropic-ai" / "claude-code" / "cli.js"
    script.parent.mkdir(parents=True)
    script.write_text("console.log('stand-in')\n", encoding="utf-8")
    (tmp_path / "node.exe").write_bytes(b"")
    (tmp_path / name).write_text(NPM_SHIM, encoding="utf-8")
    assert start([str(tmp_path / name), "--", PROMPT]) == [str(tmp_path / "node.exe"), str(script), "--", PROMPT]


@pytest.mark.parametrize("name", ["claude.BAT", "claude.cmd.", "claude.Cmd "])
def test_a_batch_file_named_in_another_letter_case_or_with_trailing_dots_is_still_checked(tmp_path, name):
    from app.services import agent_lookup

    (tmp_path / name).write_text("@echo off\r\n", encoding="utf-8")
    with pytest.raises(agent_lookup.CommandLineRefused):
        start([str(tmp_path / name), "--", PROMPT])


PNPM_SHIM = ('@SETLOCAL\r\n@IF NOT DEFINED NODE_PATH (\r\n  @SET "NODE_PATH=C:\\pnpm\\global\\5\\node_modules"\r\n) ELSE (\r\n'
             '  @SET "NODE_PATH=%NODE_PATH%;C:\\pnpm\\global\\5\\node_modules"\r\n)\r\n@IF EXIST "%~dp0\\node.exe" (\r\n'
             '  "%~dp0\\node.exe"  "%~dp0\\global\\5\\node_modules\\@anthropic-ai\\claude-code\\cli.js" %*\r\n) ELSE (\r\n'
             '  @SET PATHEXT=%PATHEXT:;.JS;=;%\r\n  node  "%~dp0\\global\\5\\node_modules\\@anthropic-ai\\claude-code\\cli.js" %*\r\n)\r\n')


def test_a_pnpm_shim_starts_node_and_its_script_with_the_prompt_untouched(tmp_path):
    script = tmp_path / "global" / "5" / "node_modules" / "@anthropic-ai" / "claude-code" / "cli.js"
    script.parent.mkdir(parents=True)
    script.write_text("console.log('stand-in')\n", encoding="utf-8")
    (tmp_path / "node.exe").write_bytes(b"")
    (tmp_path / "claude.cmd").write_text(PNPM_SHIM, encoding="utf-8")
    assert start([str(tmp_path / "claude.cmd"), "--", PROMPT]) == [str(tmp_path / "node.exe"), str(script), "--", PROMPT]


def test_a_bun_shim_starts_bun_and_its_script_with_the_prompt_untouched(tmp_path):
    script = tmp_path / "install" / "global" / "node_modules" / "tool" / "cli.js"
    script.parent.mkdir(parents=True)
    script.write_text("console.log('stand-in')\n", encoding="utf-8")
    (tmp_path / "bun.exe").write_bytes(b"")
    (tmp_path / "tool.cmd").write_text('@"%~dp0\\bun.exe" "%~dp0\\install\\global\\node_modules\\tool\\cli.js" %*\r\n', encoding="utf-8")
    assert start([str(tmp_path / "tool.cmd"), "--", PROMPT]) == [str(tmp_path / "bun.exe"), str(script), "--", PROMPT]


def test_a_launcher_that_sets_its_own_variables_goes_through_the_checked_interpreter(tmp_path):
    from app.services import agent_lookup

    (tmp_path / "App.exe").write_bytes(b"")
    launcher = tmp_path / "agy.cmd"
    launcher.write_text('@echo off\r\nset ELECTRON_RUN_AS_NODE=1\r\n"%~dp0\\App.exe" %*\r\n', encoding="utf-8")
    assert start([str(launcher), "--version"]) == [ENV["COMSPEC"], "/c", str(launcher), "--version"]
    with pytest.raises(agent_lookup.CommandLineRefused):
        start([str(launcher), "--", PROMPT])


@pytest.mark.parametrize("ch", SPECIALS + ["\x01"])
def test_a_batch_file_whose_own_path_holds_an_interpreter_character_is_refused(ch):
    from app.services import agent_lookup

    with pytest.raises(agent_lookup.CommandLineRefused) as refused:
        start([f"C:\\to{ch}ol\\claude.cmd", "--version"])
    assert "path of this program" in str(refused.value)


@pytest.mark.parametrize("words", [["C:\\Program Files\\npm\\claude.cmd", ""], ["C:\\Users\\a@b c\\claude.cmd", "--version"]])
def test_a_spaced_batch_file_path_is_refused_with_an_empty_word_or_an_at_sign(words):
    from app.services import agent_lookup

    with pytest.raises(agent_lookup.CommandLineRefused):
        start(words)


def test_an_unspaced_batch_file_path_passes_spaced_and_empty_words_through_the_interpreter():
    words = ["C:\\npm\\claude.cmd", "two words", ""]
    assert start(words) == [ENV["COMSPEC"], "/c", *words]


def test_a_refused_start_is_reported_by_the_agent_check_as_found_but_not_starting():
    from app.services import agent_lookup

    found = agent_lookup.Found("claude", "Claude Code", path="C:\\a&b\\claude.cmd", state="found")
    agent_lookup.forget()
    assert agent_lookup.check(found, env=ENV, platform="win32").state == "broken"
    assert "standard input or a file" in found.error
