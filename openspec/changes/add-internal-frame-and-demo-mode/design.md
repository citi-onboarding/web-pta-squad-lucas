## Context

See `proposal.md`. Internal pages are rendered by one component that places the ERP status strip, a link menu and the page. Every API call goes through one `ApiClient`, created lazily by `src/app/api-client.ts` and injected into features. Identity is server state checked on each page (ADR-0001).

## Goals / Non-Goals

**Goals:** the frame of the approved preview with no change to features, identity or routes; a demo that cannot leak into the normal build.

**Non-Goals:** restyling feature pages, a run-time demo switch, simulated business data.

## Decisions

### E1. The frame is app composition

`src/app/layout/` owns the frame, which replaces the link menu. It uses the wordmark of `features/auth` and the role names of `features/user-administration`; composing two features is what `src/app` is for, so no boundary changes. "Sair" stays inside the navigation, after the links, which keeps the menu rule of `auth` and its tests. At 860 px or narrower the user block is shown above the links by CSS order, and the links form two columns. Rejected: moving "Sair" out of the navigation as the preview markup did (changes the menu contract for no visible gain); a drawer menu.

The guard still renders nothing until each page's identity check answers, so the frame is not kept on screen between pages. Rejected: the preview's rendering of cached identity while the check is pending, which breaks ADR-0001.

### E2. One light theme

The dark `:root` colors are removed, `color-scheme: light` is declared and Tailwind's `dark` variant is bound to a `.dark` class that nothing sets, so existing `dark:` utilities become inert without editing feature files. This replaces the part of D9 of `redesign-auth-sign-in-experience` that kept the dark page. Rejected: deleting every `dark:` utility (wide diff across features for the same result).

### E3. Demo chosen at build time, replacing the API client

`loadDemoMode()` compares `import.meta.env.VITE_DEMO_MODE` with the literal `"true"` and only then calls `import("./demo/demo-mode")`. Vite replaces the expression at build time, so in a normal build the branch and its dynamic import are removed and no demo chunk is emitted. `main.tsx` awaits it before the first render. The module provides everything the demo needs: the in-memory `ApiClient`, the sign-in options, the notice and the person's title. `getApiClient()` returns the demo client when a demo is loaded, so a demo build never builds the HTTP client; the form signs in against the same adapter, which accepts the four e-mails and never reads the password. The shipped code keeps only neutral slots: a getter for the loaded demo and a place below the form that receives `signInAs`.

Identity, guards, sign-out and transitions run unchanged against the adapter, whose answers pass the same Zod schemas. It keeps only the chosen e-mail in `sessionStorage`. Since demo pages are under construction, it answers only sign-in, sign-out and identity; anything else is `404`. Rejected: MSW in the browser (a worker and a runtime dependency), a run-time switch or query parameter (demo code in the real bundle), a separate entry file (a second composition to keep in step).

### E4. Proof of separation

`scripts/check-demo-bundle.mjs <dir>` reads every built text file and fails on demo markers (the switch label, the people, their e-mail and the session key), or when there is no script to read. With `--expect-demo` it requires all of them, the positive control that keeps the markers honest. CI runs the first form after `pnpm build`. Playwright builds a second, demo bundle into `dist-demo/` and serves it on its own port.

### E5. ADR

Offering a simulated sign-in as a build of the same code touches identity and is cross-cutting: ADR-0006. The frame is local and reversible and gets none.

## Risks / Trade-offs

- [A demo build published as the real portal] → it signs nobody in against the API, shows a permanent notice and needs an explicit setting. CI builds without it.
- [A new demo string not covered by the markers] → the adapter, people and screen live in `src/app/demo/`, reached only through the literal check; a test keeps every marker present there.
- [Inert `dark:` utilities remain in features] → dead classes until a later cleanup.
- [Blank page between internal pages while identity is checked] → as before; accepted to keep ADR-0001.

## Migration Plan

No migration. Rollback is reverting the merge. The demo is built with `VITE_DEMO_MODE=true pnpm build`.
