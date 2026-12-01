# Vite Boilerplate

A scalable foundation for React single-page applications that consume external APIs. The repository enforces architectural boundaries while providing routing, server-state management, testing, CI, and production-ready static delivery.

## Included

- React 19 and Vite
- React Router with sign-in, invitation, role-protected pages, route error, and not-found states
- TanStack Query with conservative shared defaults
- TypeScript strict mode
- Tailwind CSS 4 through the official Vite plugin
- ESLint architecture boundaries, kebab-case naming, and no barrel files
- Zod-validated public environment variables and API contracts
- Extensible Fetch API client with timeout, abort, auth hooks, and typed errors
- Vitest, Testing Library, MSW, V8 coverage, Playwright, and axe
- Prettier, Husky, lint-staged, and a basic GitHub Actions check
- Static Docker delivery through an unprivileged Nginx image
- Project initializer, feature generator, and removable example

## Requirements

- Node.js 22.12 or later
- pnpm 12 or later (enable it with `corepack enable`)
- Docker for container validation

## Run locally

After cloning this repository, do not run `pnpm init:project`: it removes the example feature and is meant only for a repository freshly created from the template.

Start the API first (`docker compose up` in the backend repository), then:

```bash
pnpm install --frozen-lockfile
cp .env.example .env.local
pnpm dev
```

The app runs on [http://localhost:5173](http://localhost:5173) and calls the API at `VITE_API_URL` (`http://localhost:3001` by default).

## Start a project

After creating a repository from this template:

```bash
pnpm install --frozen-lockfile
pnpm init:project --name "Operations Console"
pnpm dev
```

The initializer changes package and application names, creates `.env.local`, removes the example feature, and refuses to run twice. Development is available at [http://localhost:5173](http://localhost:5173).

To work on the boilerplate itself, skip `init:project` and copy the environment file manually:

```bash
cp .env.example .env.local
pnpm dev
```

## Architecture

```text
src/app       Router, providers, routes, and application composition
    ↓
src/features  Independent business capabilities
    ↓
src/shared    Domain-independent infrastructure and primitives
```

ESLint enforces the direction. Features cannot import other features, and shared code cannot import app or feature code. Import concrete modules directly instead of creating `index.ts` barrels.

Read [docs/architecture.md](docs/architecture.md) for the rules and [docs/boilerplate-guide.md](docs/boilerplate-guide.md) for the complete Portuguese guide.

## Environment

All frontend environment values are public and embedded during `vite build`:

| Variable         | Default                 | Purpose                                          |
| ---------------- | ----------------------- | ------------------------------------------------ |
| `VITE_APP_NAME`  | `Vite Boilerplate`      | Browser title and display name                   |
| `VITE_APP_URL`   | `http://localhost:5173` | Public application URL                           |
| `VITE_API_URL`   | `http://localhost:3001` | pta-api base URL (no path)                       |
| `VITE_DEMO_MODE` | unset                   | Only `true` builds the demonstration (see below) |

Never store secrets in `VITE_*` variables. Private keys, privileged credentials, HTTP-only cookie handling, and other protected behavior belong in the backend.

### Demonstration build

To show the portal without a backend, build it with the public setting `VITE_DEMO_MODE`:

```bash
VITE_DEMO_MODE=true pnpm exec vite build --outDir dist-demo
pnpm exec vite preview --outDir dist-demo
```

Below the sign-in form, "Modo demonstração" offers four fictitious people with no password. The session is simulated in the tab, nothing calls the API, and the pages are shown as under construction. Because it cannot sign anyone in against the API, never publish this build as the real portal.

The setting is read at build time. A build without `VITE_DEMO_MODE=true` contains none of the demo: `pnpm check:demo-free` verifies `dist/` and runs in CI. `node scripts/check-demo-bundle.mjs dist-demo --expect-demo` is its control on a demo build.

## API and server state

Create the browser adapter and pass it to feature fetchers:

```ts
import { createBrowserApiClient } from "@/shared/lib/api/client";

const apiClient = createBrowserApiClient({
  getAuthHeaders: async () => ({ Authorization: "Bearer <token>" }),
});
```

The core does not implement login, token storage, refresh, redirects, or toast notifications. Features validate external responses with Zod and may expose TanStack Query options while keeping the API client injectable.

## Commands

| Command                           | Purpose                                                          |
| --------------------------------- | ---------------------------------------------------------------- |
| `pnpm dev`                        | Start Vite on port 5173                                          |
| `pnpm build`                      | Type-check and create `dist`                                     |
| `pnpm preview`                    | Preview `dist` on port 4173                                      |
| `pnpm verify`                     | Type-check, lint, and test                                       |
| `pnpm test:coverage`              | Run coverage gates                                               |
| `pnpm test:e2e`                   | Run Chromium and axe against the production build                |
| `pnpm gen:feature <name>`         | Generate a feature with API, query options, component, and tests |
| `pnpm remove:example`             | Safely remove the marked example feature                         |
| `pnpm init:project --name "Name"` | Customize a repository created from this template                |
| `pnpm skills:sync`                | Regenerate the Claude Code mirror of the CITi agent skills       |

## Branches

The integration branch is `develop`. See [CONTRIBUTING.md](CONTRIBUTING.md#branches-and-commits) for the branch naming convention and the protection rules.

## Agent skills

The CITi workflow skills live in `.agents/skills/citi-*`, which is their only authored copy. Codex reads that directory directly. Claude Code discovers skills only under `.claude/skills/`, so the repository generates a mirror there.

That mirror is generated output and is not committed. `pnpm install` and `pnpm install --frozen-lockfile` produce it through `prepare`, so **a clone where dependencies were never installed shows no CITi skills in Claude Code**. Run `pnpm install`, or `pnpm skills:sync` on its own, and they appear.

Edit the skills in `.agents/skills/`, never in the mirror — `pnpm skills:check` fails when the two diverge.

## Static delivery and Docker

The production build is a static SPA. The included Nginx configuration:

- serves generated assets from `dist`;
- falls back to `index.html` for browser routes;
- caches hashed assets for one year;
- exposes `/health.json` with caching disabled.

`/health.json` only confirms that frontend files are being served. Backend and external dependency health must be monitored by their own services.

```bash
docker build -t vite-boilerplate .
docker run --rm -p 3000:8080 vite-boilerplate
```

## Repository setup

See [docs/future-improvements.md](docs/future-improvements.md) for intentionally deferred repository settings, such as CodeQL and dependency review, and for deferred product decisions.
