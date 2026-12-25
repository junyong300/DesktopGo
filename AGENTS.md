# DesktopGo Git workflow conventions

Follow the single-trunk process in [CONTRIBUTING.md](CONTRIBUTING.md). `master` is the only long-lived trunk; released versions are marked with Git tags.

- Before starting, check `git status -sb`, the current branch, and `git worktree list`. Continue follow-up changes for the same task on the original task branch.
- New features, complex fixes, refactors, and performance work by default create a short-lived branch from the latest `master`, using prefixes such as `feat/`, `fix/`, `refactor/`, or `perf/`, followed by a lowercase hyphenated name. Small copy edits and independent small fixes may be handled directly on the trunk.
- Parallel tasks should prefer separate worktrees; preserve other tasks' changes and never automatically stage, reset, or clean up the user's worktree.
- Before committing, review the diff and group it according to the project commit standard. When only asked to commit, commit locally on the current branch only; do not push, merge, or delete branches without explicit authorization.
- When the user asks for merging and cleanup, verify first, then merge into `master`. Prefer fast-forward for ordinary merges; after a squash merge, verify the PR and changes. Clean up the corresponding temporary branch and worktree only after confirming all work is preserved.
