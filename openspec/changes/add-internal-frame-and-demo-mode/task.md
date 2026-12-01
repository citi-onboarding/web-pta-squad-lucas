---
title: Internal frame, light portal and build-time demo mode
date: 2026-11-30
owners: [João]
tags: [web, auth, layout, demo]
related_specs:
  [openspec/changes/add-internal-frame-and-demo-mode/specs/auth/spec.md]
related_adrs: [ADR-0001, ADR-0006]
---

# Internal frame, light portal and build-time demo mode

## Objective

Give the internal pages the frame approved in the local preview (side menu, brand, name and role, "Sair", light appearance, "Em construção" on pages without a feature) without removing any working feature, and offer the preview's demo mode as a separate build for showing the portal without a backend.

## Scope

### Included

- A shared frame around every internal page, including the refused one.
- "Em construção" on every page without a feature.
- A light appearance for the whole portal under any color scheme preference.
- A demo mode, only in a build made with `VITE_DEMO_MODE=true`, with four fictitious people, no password and no request to the API.
- An automated check that the normal build contains no demo code.

### Out of scope / Non-goals

- New features on the placeholder pages.
- Changes to the API contract, session, identity checks or route protection.
- A demo switch at run time, and any credential.

## Rules and contract

| Item       | Definition                                                                                                                                            |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fields     | Demo people: Patrícia Lins (Vendedora), Fernanda Cavalcanti (Gerente), Sérgio Barros (Financeiro), Lucas Moura (Administrador). No password.          |
| Uniqueness | Not applicable.                                                                                                                                       |
| Listing    | Menu entries and their order are those of `auth` role access.                                                                                         |
| Update     | Not applicable.                                                                                                                                       |
| Deletion   | Not applicable.                                                                                                                                       |
| Errors     | A failed "Sair" is reported in the frame and the user stays signed in. In the demo, an e-mail that is not one of the four people is refused as usual. |

In the real sign-in, "Usuários", "Contratos e avisos", "Sincronização com o ERP" and the ERP status strip keep working. Only in the demo are those three pages "Em construção", with no ERP strip.

## Acceptance criteria

- [ ] Given a signed-in user, when any internal page opens, then the frame shows the brand, the role's menu with the current page marked, the user's name and role and "Sair".
- [ ] Given the real sign-in, when "Usuários", "Contratos e avisos" or "Sincronização com o ERP" opens, then the feature works inside the frame, below the ERP status strip.
- [ ] Given a page with no feature, when it opens, then its title and "Em construção" are shown.
- [ ] Given a dark color scheme preference, when any page opens, then it is light.
- [ ] Given 390 px, when internal pages and the demo sign-in are viewed, then there is no horizontal page scroll and no automatically detectable WCAG 2.1 A or AA violation.
- [ ] Given the demo build, when a person is chosen, then their role destination opens with no password and no request to the API.
- [ ] Given the normal build, then it contains no demo option, people, simulated adapter or demo data.

## Technical constraints

- Dependencies flow from `src/app` to `src/features` to `src/shared`.
- ADR-0001 stays: identity is server state, asked again on each page, with route protection composed in `src/app`. In the demo the "server" is the in-memory adapter behind the same API client boundary.
- No new runtime dependency.

## Context and references

- `openspec/changes/s1-04-web-authentication/specs/auth/spec.md` (role menu, destinations, sign-out, narrow viewport).
- `openspec/changes/redesign-auth-sign-in-experience/` (transitions that the frame's "Sair" uses).
- Local preview approved by João on 2026-11-30 (kept outside the repository).

## Pending decisions

None. João decided on 2026-11-30: working features stay in the real sign-in; only the demo shows them as "Em construção"; the demo exists only in a build with the public flag.
