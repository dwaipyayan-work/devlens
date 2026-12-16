# DevLens

DevLens is a lightweight workspace for the everyday chores of building software:
writing up bugs, running through manual test cases, and keeping the prompts you reuse.
It runs entirely in your browser. There is no server and no account.

> Status: v1.0 in development. Modules land one GitHub issue at a time.

## What it does (v1.0)

| Module | What you can do |
| --- | --- |
| Dashboard | See open bugs, test pass rate and prompt count at a glance |
| Bug Reporter | Record bugs and copy a GitHub-ready issue title and body |
| Testing Workspace | Keep test cases and mark each passed, failed, blocked or not run |
| Prompt Library | Save, tag, search and copy prompts |
| Backup | Export all data to a JSON file and import it again |

## Requirements

- Node.js 22.12 or newer (Node 24 LTS recommended). Check with `node --version`.
- npm (comes with Node).
- A current Chrome, Edge, Firefox or Safari.

## Local setup

```bash
git clone https://github.com/dwaipyayan-work/devlens.git
cd devlens
npm ci          # installs the exact versions in package-lock.json
npm run dev     # opens the app at http://localhost:5173
```

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the dev server with hot reload |
| `npm test` | Runs Vitest in watch mode |
| `npm test -- --run` | Runs every test once (what CI runs) |
| `npm run lint` | Lints with oxlint |
| `npm run build` | Type-checks and builds to `dist/` |
| `npm run preview` | Serves the production build locally |

## Where your data lives

Everything is stored in your browser's LocalStorage under keys that start with
`devlens:`. It stays on your machine and is never sent anywhere.

That also means data belongs to one browser on one address. Clearing site data,
switching browser, or opening the app on a different port starts empty.
Use **Backup, Export** regularly, and **Import** to restore.

## Known limits (v1.0)

- Two open DevLens tabs can overwrite each other's changes. Use one tab.
- Open the app on `localhost`. Some browser features it uses need a secure
  context and do not work on a plain-http LAN address.

## Project structure

```text
src/
  app/        shell and module registry
  features/   one folder per module
  shared/     storage, backup, shared types and helpers
```

## Contributing

Work is tracked as GitHub issues and done one issue per branch and pull request.
See [CONTRIBUTING.md](CONTRIBUTING.md) for branch names, commit messages and the
definition of done.
