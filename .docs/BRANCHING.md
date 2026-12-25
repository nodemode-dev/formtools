# Branching model

The branch model for FormTools. The repository has one owner and a co-owner, and agents do much of the work, so the process is light: one protected release branch, short-lived work branches, and every change lands through a pull request merged with a merge commit.

## The branches

```
main ────●──────────●──────────●──────── protected, always releasable; releases are built from compile_vX.Y.Z
          \        /          /
           feat/[topic]-[x.y.z]          work branches, short-lived,
            fix/[topic]-[x.y.z]          deleted after merge
```

| Branch | Role | Rules |
| --- | --- | --- |
| `main` | Stable, releasable at any commit | Protected: pushes are blocked. Receives pull requests only, merged with a merge commit, never squashed or rebased. CI must pass. |
| `feat/[topic]-[x.y.z]` | New capability | Branch from `main`, pull request back to `main`. |
| `fix/[topic]-[x.y.z]` | Bug fix | Branch from `main`, pull request back to `main`. |
| `docs/[topic]` | README, wiki and other documentation | Branch from `main`, pull request back to `main`. No version bump. |
| `chore/[topic]` | Tooling, scripts, dependencies, CI | Branch from `main`, pull request back to `main`. |
| `compile_vX.Y.Z` | Release artifact, not a working branch | Created or moved to main's head by `formai-build` only. Never create or push it by hand. |

## Workflow

1. `git switch main && git pull`, then `git switch -c feat/[topic]-[x.y.z]`.
2. Commit in small steps: `type(scope): plain sentence (X.Y.Z)`. No co-author or attribution trailer and no "Generated with" line. Author and committer of nodemode-ai's own work are `nodemode-ai <mackin@nodemode.ai>`. A contributor, and any chat or agent working for one, commits under the contributor's own name and GitHub email; nobody re-authors, re-signs, squashes or rebases another person's commits.
3. For a release, the last commit bumps every version site: `chore(release): version x.y.z (x.y.z)` (the list is on the wiki's Releasing page).
4. For nodemode-ai's own work, `fpush` signs the commits, pushes, opens the pull request into `main` and merges it with a merge commit when the checks pass.
5. Delete the branch after the merge.

## Releases and tags

Semver: patch for fixes, minor for features, major for milestones or breaking changes. Versions and tags read `v` then three dot-separated integers (`v0.17.2`), never underscores or hyphens inside the version. After a release commit merges, the owner runs `formai-build`, which points `compile_vX.Y.Z` at main's head and starts formcompiler's release; the draft release is tagged `vX.Y.Z` at that commit, so tags exist only on `main`. A person reviews and publishes the draft.

## GitHub protection settings

One-time setup in Settings, Branches, for `main`: require a pull request before merging, require the CI checks, allow merge commits only, block force pushes, block deletions.

## Keeping branches healthy

- Merge `main` into a work branch when it drifts; resolve conflicts on the branch.
- Branches live days, not weeks.
- A change to a subsystem's contract or to what the person sees updates its page in `.docs/wiki/` in the same pull request.
