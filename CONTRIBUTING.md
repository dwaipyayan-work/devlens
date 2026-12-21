# Contributing to DevLens

One GitHub issue, one branch, one pull request. Nothing reaches `main` except through
a reviewed pull request with green CI.

## Branch names

```
<type>/<issue-number>-<short-slug>
```

- `type` is one of `feat`, `fix`, `chore`, `docs`, `test`, `ci`.
- `short-slug` is 2 to 4 lowercase words joined by hyphens.

| Example | When |
| --- | --- |
| `feat/5-bug-reporter` | New user-facing behaviour |
| `fix/12-steps-lost-on-reload` | A bug |
| `chore/1-scaffold` | Tooling, config, dependencies |
| `ci/2-pr-checks` | GitHub Actions |
| `docs/14-readme-backup` | Documentation only |
| `test/15-pass-rate-edge-cases` | Tests only |

Always branch from an up-to-date `main`:

```bash
git switch main
git pull --ff-only          # fast-forward only: fails loudly instead of making a merge commit
git switch -c feat/5-bug-reporter
```

In Claude Code, `/features <issue-number>` runs this workflow for one open issue. It asks for
approval before committing, pushing or opening a pull request.

## Commit messages

[Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<scope>): <summary in the imperative, max 72 characters>

<optional body: why this change, not what the diff already shows>

Refs #<issue-number>
```

- `type`: same list as branches.
- `scope`: `app`, `storage`, `backup`, `bugs`, `tests`, `prompts`, `dashboard`, `repo`.
- Summary: imperative mood ("add", not "added"), no full stop.

Examples:

```
feat(bugs): copy GitHub-ready issue body
fix(storage): keep corrupt data before saving
test(tests): cover pass rate with zero runs
chore(repo): add tailwind and vitest
```

Keep commits small: one logical step each, and each one should still build.

## Pull requests

- Title uses the commit format, because the squash-merge commit takes the PR title:
  `feat(bugs): record and manage bugs`.
- Body contains `Closes #<issue>`, the ticked acceptance criteria, the pasted output
  of the verification commands, and the manual test script for UI changes.
- Merge with **Squash and merge**, then delete the branch.

## Definition of done

An issue is done only when every box is true:

- [ ] Every acceptance criterion in the issue is met and ticked in the PR.
- [ ] Each [unit] criterion has a passing Vitest test named after it.
- [ ] `npm run lint`, `npm test -- --run` and `npm run build` pass locally, with the
      real output pasted in the PR.
- [ ] CI is green on the PR.
- [ ] UI changes: a numbered manual test script is in the PR, each step marked pass.
- [ ] No new dependency, unless the issue approved it.
- [ ] No `localStorage` use outside `src/shared/storage/`.
- [ ] README or CLAUDE.md updated if setup, commands or rules changed.
- [ ] The PR is reviewed and squash-merged, the branch deleted, the issue closed.
