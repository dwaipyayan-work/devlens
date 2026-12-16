# DevLens

A lightweight developer productivity workspace. v1.0 helps one developer file bugs as
GitHub-ready Markdown, track manual test cases, and reuse prompts. Keep it small:
the goal is a useful tool and a clean, professional workflow, not a big codebase.

Workflow rules (branches, commits, definition of done) are in @CONTRIBUTING.md.
The prioritized work is in GitHub issues; work on exactly one issue at a time.

## Stack
React 19, Vite 8, TypeScript (strict), Tailwind CSS 4, LocalStorage, Vitest, oxlint.
Node 22.12 or newer. Client-only: no backend.

## Commands
- `npm run dev`            app at http://localhost:5173 (use localhost, not a LAN IP)
- `npm test -- --run`      all tests once
- `npx vitest run <path>`  one folder or file
- `npm run lint`           oxlint
- `npm run build`          type-check (`tsc -b`) and production build

## Architecture
- `src/app/`: the shell (sidebar, active module in `useState`) and `modules.ts`,
  the registry of `{ id, label, Component, summary? }`.
- `src/features/<name>/`: one folder per module (dashboard, bug-reporter,
  testing-workspace, prompt-library). Only `modules.ts` imports features.
  Features never import each other. The Dashboard reads `summary()` from the registry.
- `src/shared/`: code that knows no feature: `storage/`, `backup/`, `types.ts`, `lib/`.
- All persistence goes through `src/shared/storage/storage.ts`.
  No other file touches `localStorage`.
- Never discard stored data: unreadable data is copied to `<key>:corrupt` before any save.
  Changing a stored type's shape needs a version bump and a migration function.

## Conventions
- Strict TypeScript, no `any`, string-literal unions instead of `enum`.
- Function components and hooks, named exports, Tailwind classes in JSX.
- Logic (formatting, parsing, counting, search) goes in pure `.ts` files, not components.
- One component per module to start; split only past ~200 lines or on reuse.
- Native `confirm()` for destructive actions.

## Testing
- Vitest runs in Node (`environment: 'node'`). No DOM-testing libraries in v1.
- Every pure `.ts` file has a `*.test.ts` beside it. Pass `memoryStorage()` instead of
  `localStorage` in tests.
- Write the issue's [unit] acceptance criteria as tests first and watch them fail.
- Use exact expected strings for generated Markdown; no snapshot files.
- UI changes need a short numbered manual test script in the PR.

## Rules
- Do not add a dependency without asking and explaining why existing code is not enough.
- Never claim tests pass without running them. Report the real output.
- Never skip, delete or weaken a test to make it pass.
- Explain non-obvious commands and decisions in a sentence or two.
- Ask for explicit approval before every `git commit` and before ANY GitHub write:
  creating issues, pushing, opening, commenting on or merging PRs, tags, releases,
  settings. Creating a local branch is fine.
