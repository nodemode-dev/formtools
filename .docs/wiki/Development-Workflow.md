# Development workflow

Read `CLAUDE.md` and `AGENTS.md` at the repository root first. Their rules bind every change, whether a person or an agent makes it. For changing the code, the `formtools-harness` skill in `.claude/skills/` routes the work.

## Conventions

1. **Surgical edits.** Hand-made edits, one region per change. No sed, scripts, patches or bundles on tracked files. New files are written whole.
2. **Zero DOM flash.** Render once, then patch in place, with space reserved before content arrives.
3. **Tokens and icons.** Colours and z-index from tokens only; icons are inline `currentColor` SVG; no icon libraries. The three-star sparkle icon is banned app-wide (`./formtools sparkle`).
4. **Text.** No emoji anywhere; no em dash in Markdown (use the interpunct).
5. **No comments in code.** Near-zero comments; the reasons live in the HASHOUT logs.
6. **Versions** are `v*.*.*` with dots, bumped together at every version site by hand (see [[Releasing]]).
7. **Licences.** Check `docs/encyclopedia/engines/engine-licensing-matrix.md` before any dependency. GPL stays out of the distributed app, AGPL is used nowhere, LGPL is dynamically linked or a separate process. Every dependency gets a `NOTICE.md` row in the same commit.
8. **No duplicated siblings.** Transcoding, libraries, layered editing, PDF editing, video, audio, sculpting, boards, launching and installing belong to other Form apps; FormTools hands off.
9. **Vite** keeps `server.host` false with a pinned port.
10. **Tests** are added when the owner asks; a change in behaviour updates its tests in the same pull request; every test follows the rules in `docs/TESTING.md`.
11. **Agents kit.** Run `./formtools agents sync` after changing a skill and `./formtools agents check` before committing.
12. **Planning documents** (DEV_PLAN, BUILD_NOTES, the root HASHOUT_LOG) live in the planning sidecar zip, not in this tree.

## HASHOUT logs

Read before editing, write in the same change, newest first: `backend/HASHOUT_LOG.md`, `frontend/HASHOUT_LOG.md`, `src-tauri/HASHOUT_LOG.md`, `setup/HASHOUT_LOG.md`, `android/HASHOUT_LOG.md`, one per engine tool module (for example `backend/app/tools/image/HASHOUT_LOG.md`, `backend/app/tools/media/HASHOUT_LOG.md`) and several beside window code (`frontend/src/overlay/HASHOUT_LOG.md`, `frontend/src/ui/docview/HASHOUT_LOG.md` and others).

## What CI checks

`.github/workflows/ci.yml` runs on every pull request and on pushes to main and `compile_v*`:

| Job | What it checks |
| --- | --- |
| `frontend` | `npm ci` and `npm run build` on Node 22 |
| `lint` | `tsc --noEmit`, byte-compile of `backend` and `setup`, `./formtools agents check`, `./formtools mcpb check`, `./formtools sparkle` |
| `backend` | `formtools_engine.py --selfcheck`, then boots the engine and probes `/api/health` and `/api/capabilities` |
| `test` | vitest in `frontend/`, pytest in `backend/tests`, `python setup/notices.py --check` |
| `scripts` | `bash -n` on `formtools`, `formtools_oc_install` and every shell script in `setup/` |
| `text-rules` | no em dash in tracked Markdown, no emoji in tracked text |

`.github/workflows/wiki.yml` publishes `.docs/wiki/` (see [[Home]]). No job builds the desktop bundle, checks the Rust shell or builds the APK; formcompiler does those at release time.

## Commits and pull requests

Every commit of nodemode-ai's own work has one author and committer, `nodemode-ai <mackin@nodemode.ai>`. A contributor, and any chat or agent working for one, commits under the contributor's own name and GitHub email; nobody re-authors, re-signs, squashes or rebases another person's commits. No co-author or attribution trailer and no "Generated with" line. Messages follow `type(scope): plain sentence (X.Y.Z)`, with the version bump commit last. Work happens on a branch from main and lands through a pull request merged with a merge commit; for nodemode-ai's own work, `fpush` signs, opens and merges it. The branch model is in `.docs/BRANCHING.md`.
