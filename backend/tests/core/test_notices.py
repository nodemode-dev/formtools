import json
import re
import sys
import tomllib

import pytest

from tests.conftest import REPO

sys.path.insert(0, str(REPO / "setup"))

import notices  # noqa: E402

FILE = REPO / "THIRD-PARTY-NOTICES.txt"


def pinned(name: str) -> str:
    text = (REPO / "backend" / "requirements.txt").read_text(encoding="utf-8")
    return re.search(rf"^{name}(?:\[[^\]]*\])?==([^\s;]+)", text, re.M | re.I).group(1)


def npm_version(name: str) -> str:
    return json.loads((REPO / "frontend" / "package-lock.json").read_text(encoding="utf-8"))["packages"][f"node_modules/{name}"]["version"]


def crate_version(name: str) -> str:
    packages = tomllib.loads((REPO / "src-tauri" / "Cargo.lock").read_text(encoding="utf-8"))["package"]
    return next(p["version"] for p in packages if p["name"] == name and "source" in p)


def section(text: str, header: str) -> str:
    start = text.index(f"\n{header}\n")
    end = text.find("\n" + "=" * 78 + "\n", start + 1)
    return text[start:end]


def without(text: str, header: str) -> str:
    return text.replace(section(text, header), "\n", 1)


def test_the_engine_serves_the_licence_texts_of_what_the_app_ships(client):
    res = client.get("/api/notices")
    assert res.status_code == 200 and res.headers["content-type"].startswith("text/plain")
    body = res.text
    fastapi = section(body, f"python: fastapi {pinned('fastapi')}")
    assert "Permission is hereby granted, free of charge" in fastapi and "Sebastián Ramírez" in fastapi
    three = section(body, f"npm: three {npm_version('three')}")
    assert "three.js authors" in three and "THE SOFTWARE IS PROVIDED \"AS IS\"" in three
    assert f"\ncrate: tauri {crate_version('tauri')}\n" in body
    assert "\nbinary: ffmpeg " in body and "lgpl-2.1.txt" in section(body, f"binary: ffmpeg {notices.constant(notices.FFMPEG_RECORD, 'RELEASE')}")


def test_the_notices_are_not_served_to_a_page_from_another_origin(bare):
    res = bare.get("/api/notices", headers={"origin": "http://evil.example"})
    assert res.status_code == 403 and "Permission is hereby granted" not in res.text


def test_a_build_without_the_notices_file_says_so_instead_of_inventing_one(client, monkeypatch, tmp_path):
    from app.core import config

    monkeypatch.setattr(config, "notices_path", lambda: tmp_path / "none.txt")
    res = client.get("/api/notices")
    assert res.status_code == 404 and res.json() == {"ok": False, "error": "The third-party notices are not in this build"}


def test_the_committed_notices_cover_everything_that_ships():
    assert notices.check(str(FILE)) == []


def test_the_check_names_a_pinned_engine_package_and_a_window_package_that_lost_their_notice(tmp_path):
    text = FILE.read_text(encoding="utf-8")
    text = without(without(text, f"python: fastapi {pinned('fastapi')}"), f"npm: three {npm_version('three')}")
    edited = tmp_path / "THIRD-PARTY-NOTICES.txt"
    edited.write_text(text, encoding="utf-8")
    problems = notices.check(str(edited))
    assert f"python fastapi {pinned('fastapi')} is pinned but the notices list None" in problems
    assert f"npm three {npm_version('three')} ships but has no notice" in problems
    assert all("fastapi" in line or "three" in line for line in problems)


def test_the_check_names_a_crate_whose_locked_version_moved_and_a_section_with_no_text(tmp_path):
    version = crate_version("tauri")
    text = FILE.read_text(encoding="utf-8").replace(f"\ncrate: tauri {version}\n", "\ncrate: tauri 0.0.1\n", 1)
    block = section(text, "crate: tauri 0.0.1")
    text = text.replace(block, "\ncrate: tauri 0.0.1\nLicence: MIT\nSource: https://example.invalid\n", 1)
    edited = tmp_path / "THIRD-PARTY-NOTICES.txt"
    edited.write_text(text, encoding="utf-8")
    problems = notices.check(str(edited))
    assert f"crate tauri {version} ships but has no notice" in problems
    assert "crate tauri 0.0.1 has a notice but no longer ships" in problems
    assert "crate tauri 0.0.1 has neither a licence text nor a note saying why" in problems


def test_a_missing_notices_file_fails_the_check(tmp_path):
    assert notices.check(str(tmp_path / "THIRD-PARTY-NOTICES.txt")) == ["THIRD-PARTY-NOTICES.txt is missing"]


@pytest.mark.parametrize("name, words", [("python", "PYTHON SOFTWARE FOUNDATION LICENSE VERSION 2"),
                                         ("pyinstaller-bootloader", "GNU GENERAL PUBLIC LICENSE")])
def test_the_runtime_that_starts_the_frozen_engine_carries_its_licence_text(name, words):
    found = [s for s in notices.parse(FILE.read_text(encoding="utf-8")) if s.kind == "runtime" and s.name == name]
    assert len(found) == 1
    assert any(words in body for _file, body in found[0].files)


def test_every_crate_listed_carries_a_licence_text_with_its_source_named():
    import notices_crates

    crates = [s for s in notices.parse(FILE.read_text(encoding="utf-8")) if s.kind == "crate"]
    assert crates and all(s.files for s in crates)
    vendored = [s for s in crates if "setup/licence_texts/crate/" in s.note]
    assert vendored
    for s in vendored:
        folder = notices_crates.vendored_folder((s.name, s.version))
        assert (REPO / "setup" / "licence_texts" / "crate" / f"{s.name}-{s.version}" / "SOURCE.txt").is_file()
        kept = notices_crates.vendored_texts((s.name, s.version))
        assert kept is not None
        assert [(n, b.replace("\r\n", "\n").rstrip("\n")) for n, b in kept["files"]] == [(n, b.rstrip("\n")) for n, b in s.files]
        assert ("upstream, from https://" in s.note) or ("reconstructed from the SPDX" in s.note), s.note
        assert folder.endswith(f"{s.name}-{s.version}")


def test_a_vendored_text_names_its_upstream_ref_or_its_reconstruction():
    import notices_crates

    upstream = "Upstream licence files.\nRepository: https://github.com/example/crate\nRef: abc123\nFiles:\n"
    assert notices_crates.describe_origin(upstream, ["LICENSE"]) == (
        "The LICENSE text below is upstream, from https://github.com/example/crate at abc123.")
    rebuilt = ("reconstructed from SPDX MIT\n\nDeclared licence: MIT\nCopyright holders named in the metadata: A Person\n"
               "Standard text: spdx/license-list-data v3.29.0\n")
    assert notices_crates.describe_origin(rebuilt, ["LICENSE"]) == (
        "No licence file exists upstream either, so the LICENSE text below is reconstructed from the SPDX MIT text "
        "in spdx/license-list-data v3.29.0, with the copyright holders from its Cargo.toml (A Person).")
