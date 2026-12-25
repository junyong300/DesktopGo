# DesktopGo Branch and Contribution Guide

`master` is the GitHub default branch and the only long-lived trunk. Released versions are identified by `vX.Y.Z` tags. Daily development creates a branch per task; no long-lived branches are kept per developer or per version.

## Starting a task

First confirm the worktree is clean. If a branch for the same task already exists, keep using it; if other tasks have changes, preserve the original worktree and create a new one instead.

```bash
git status -sb
git switch master
git pull --ff-only origin master
git switch -c fix/cross-volume-import
```

Branch names use lowercase English and hyphens. One branch corresponds to one task that can be merged and rolled back independently.

| Purpose | Example branch names |
| --- | --- |
| New features, bug fixes | `feat/icon-drag-out`, `fix/cross-volume-import` |
| Refactors, performance improvements | `refactor/icon-grid`, `perf/startup` |
| Docs, maintenance | `docs/user-guide`, `chore/update-toolchain` |
| Parallel acceptance, urgent fixes for old releases | `release/v1.1.0`, `hotfix/v1.0.9-updater` |

When multiple tasks run in parallel, each task gets its own directory. For example, start another task from a synced trunk:

```bash
git worktree add ../DesktopGo-search -b feat/search-filter master
```

## Committing and merging

1. Write Chinese Conventional Commits according to the [commit standard](.agents/skills/commit/references/commit-standard.md). Commit the implementation, related tests, and usage notes together, and keep other tasks' changes out.
2. Run the project checks appropriate to the change, and keep the commit hooks. Windows interactions that need real-device verification are verified by the developer. Small copy edits or independent small fixes may be committed directly to `master`.
3. When collaboration is needed, push the task branch and open the PR against `master`. Prefer **Squash and merge** for fragmented commits; the PR title follows the commit standard. History with independent value may be preserved. For local merges, prefer `git merge --ff-only <task-branch>` on `master`. If fast-forward fails, first check for divergence; never force-overwrite the trunk.
4. After merging, confirm the changes have landed in `master`. GitHub automatically deletes the merged PR's source branch. Other local clones can set `git config --local fetch.prune true` so stale remote-tracking refs are pruned on fetch.
5. After syncing the trunk, first confirm the task directory with `git worktree list`, and remove the task worktree only when there are no uncommitted changes. Clean up ordinary-merge local branches with `git branch -d <task-branch>`. A squash merge creates a new commit; if Git refuses deletion, first verify the merged PR and remaining changes — never force-delete based on the branch name alone.

## Releases and urgent fixes

- Regular releases run the [release process](docs/RELEASE_PROCESS.md) from `master`; verify the build commit before tagging the formal release. Test builds use `vX.Y.Z-test.*`.
- Only when acceptance and next-version development must proceed in parallel, cut a `release/vX.Y.Z` branch from the pending release commit. During acceptance, only release fixes are accepted. After release, merge the fixes back into the trunk and clean up the branch.
- When the trunk already contains unreleased features, create a hotfix branch from the affected formal tag, for example `git switch -c hotfix/v1.0.9-updater v1.0.9`. Release a patch version from that branch, then sync the fix back to `master` without bringing the trunk's unreleased features into the patch.

## Website deployment

Changes related to the website on `master` trigger [deploy-website](.github/workflows/deploy-website.yml). The GitHub repository variable `CLOUDFLARE_PAGES_PRODUCTION_BRANCH` corresponds to the Cloudflare Pages project's production branch identifier, which may differ from the Git branch. When adjusting the Pages production identifier, update that variable in sync; there is no need to keep a Git branch with the same name.
