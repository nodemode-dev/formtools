# Releasing

FormTools builds nothing for release in its own repository. formcompiler (nodemode-dev/formcompiler) builds, signs and drafts every release from its registry entry for FormTools; this repository holds the source, the scripts formcompiler calls and the version sites.

## Version sites

The last release commit (`chore(release): version 0.17.2 (0.17.2)`) bumped these together, by hand:

| File | What changes |
| --- | --- |
| `frontend/src/version.ts` | `VERSION` (the dispatcher and About read it) |
| `frontend/package.json`, `frontend/package-lock.json` | the package version |
| `backend/app/__init__.py` | the engine's version |
| `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml`, `src-tauri/Cargo.lock` | the shell's version (the Android build reads `src-tauri/tauri.conf.json`) |
| `setup/cli.py`, `setup/mcp_stdio.py` | the fallback version these scripts report |
| `setup/mcpb/manifest.json` | the Claude Desktop extension's version |
| `demo/assets/demo.js` | the version the offline demo shows |
| `README.md` | the version badge and the Live status badge |
| `CLAUDE.md`, `AGENTS.md` | the released version they name |
| `CHANGELOG.md` | the new release's section, dated in US Eastern time |

From this wiki on, `.docs/wiki/Home.md` (the **Current version** line) is a version site too.

## The release

1. Bump every version site in one `chore(release): version x.y.z (x.y.z)` commit, last on the branch, with the release's `CHANGELOG.md` section.
2. `fpush` signs the commits, opens the pull request and merges it with a merge commit (never squash) when CI passes.
3. The owner runs `formai-build`, which creates `compile_vX.Y.Z` at main's head (or moves it there) and starts formcompiler's release. Never create or push a `compile_v*` branch by hand.
4. formcompiler gates the commit on CI, drives this repository's `./formtools` scripts on each desktop runner (its registry entry uses the contract build mode, with `install` and `install-desktop` first), signs the macOS and Windows builds, and drafts the release `vX.Y.Z`. Its experimental `android` extra runs `setup/build_android` and attaches the APK when it builds; a failed extra does not fail the release (see [[Android]]).
5. The owner reviews the draft release and publishes it; formcompiler's publishing pipeline then feeds the catalogue and the download host.

## Helper programs

FFmpeg is published in formai-binaries and pinned in `backend/app/tools/media/record.py` (release and SHA-256 of every file). Moving to a new FFmpeg release changes that record, `NOTICE.md` and `THIRD-PARTY-NOTICES.txt` in one change (as v0.17.1 did). ExifTool is pinned in `backend/app/tools/exif/fetch.py`.

## Third-party notices

`python3 setup/notices.py` writes `THIRD-PARTY-NOTICES.txt`; `--check` (in CI) fails when a pinned package, npm module, crate or helper program is missing from it. The freeze puts the file at the top of the frozen engine and the bundle carries it beside `LICENSE` and `NOTICE.md`.
