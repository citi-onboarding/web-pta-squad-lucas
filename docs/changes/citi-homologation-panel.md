---
change_id: citi-homologation-panel
date: 2026-12-09
status: in-progress
owners: [lucascavalcannti]
tags: [web, homologation, delivery]
related_adrs: []
openspec_change: openspec/changes/citi-homologation-panel/
---

# CITi homologation panel only for tabs opened by its link

## Objective

Show the CITi homologation panel beside the deployed portal when the client opens it through the panel's "Abrir a versão de teste" link, without making any other visit download or run the panel's script.

## Change made

- **Loader in `index.html`:** an inline loader next to the theme script.
  - It reads `#citi=<token>` from the address with the panel's own token rule (`/^[A-Za-z0-9_-]{20,128}$/`), or `citi-hom:token` from the tab's session storage, read inside `try`.
  - Only then, once the page is parsed, it appends `https://painel-citi-production.up.railway.app/homologa/v1.js` to `<head>`.
- **Instead of the suggested tag:** the panel's team suggested a fixed `<script src=… defer>` tag. It would make every visit, including sellers in production, download and run a file served by another origin, so the loader keeps that file away from them.
- **Script review:** the script was read before this change.
  - Without a token it exits at once.
  - With one, it reads no cookie, `localStorage`, form or page content, and does not wrap `fetch`.
  - It talks only to its own origin, sending what the person types in the panel, and draws its panel in a Shadow DOM.

## Resulting behavior

- Opening the portal through the panel link (`#citi=<token>`) loads the panel script once. The script then stores the token and removes it from the address.
- Reloading that tab keeps the panel, because the token is in the tab's session storage.
- A normal visit, or a link with an invalid token, makes no request to the panel.
- A panel that fails to load leaves the portal working as usual.

## Impact

- **Web delivery:** `index.html` only. There is no Content Security Policy in `nginx.conf.template`, so nothing else changes.
- **Backend, API, environment variables:** none.
- **Exposure:** a third-party script runs in the portal's origin only for tabs opened by the panel link. The panel's file is not pinned, so a change on the panel's side reaches those tabs.

## Validations executed

- **Red:** `pnpm exec playwright test e2e/citi-homologation.spec.ts` failed 3 of 5:
  - the panel link and the stored token did not load the script;
  - the 404 case made no request.

  The two "does not load" cases passed from the start. The tests are Playwright only, because the loader lives in `index.html`, which jsdom does not run.

- **Green:** `e2e/citi-homologation.spec.ts` 5 of 5. With `e2e/auth.spec.ts` and `e2e/application.spec.ts`, 27 of 27.
- **Static checks and build:**
  - `pnpm verify`: typecheck, lint, Vitest 1348 of 1348, `openspec validate --all --strict` 24 of 24, skills check, all passed;
  - `pnpm build` passed, with the loader in `dist/index.html`;
  - Prettier with `--end-of-line auto` passes on the changed files.

## Related artifacts

- Proposal: `openspec/changes/citi-homologation-panel/proposal.md`
- Specification: `openspec/changes/citi-homologation-panel/specs/citi-homologation/spec.md`
- Design: `openspec/changes/citi-homologation-panel/design.md`
- Tasks: `openspec/changes/citi-homologation-panel/tasks.md`
- ADR: not applicable. The change is local to `index.html` and reversible.

## Usage

On the CITi homologation panel, open the case and choose "Abrir a versão de teste". The portal opens in a new tab with the CITi panel beside it, or as a tab on the edge to expand. Opening the portal directly shows no panel.

## Implementation notes

- **Order of execution:** a script appended by code runs as soon as it downloads, so the loader appends it after `DOMContentLoaded`, like the `defer` of the suggested tag.
- **Panel address:** it is fixed in `index.html`; a second address would be a one-line change.
