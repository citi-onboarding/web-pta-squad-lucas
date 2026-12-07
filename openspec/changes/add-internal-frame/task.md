---
title: Internal frame and light portal
date: 2026-11-30
owners: [João]
tags: [web, auth, layout]
related_specs: [openspec/changes/add-internal-frame/specs/auth/spec.md]
related_adrs: [ADR-0001]
---

# Internal frame and light portal

## Objective

Give the internal pages the frame approved in the local preview (side menu, brand, name and role, "Sair", light appearance, "Em construção" on pages without a feature) without removing any working feature.

## Scope

### Included

- A shared frame around every internal page, including the refused one.
- "Em construção" on every page without a feature.
- A light appearance for the whole portal under any color scheme preference.

### Out of scope / Non-goals

- New features on the placeholder pages.
- Changes to the API contract, session, identity checks or route protection.
- Any credential, demonstration build or simulated sign-in. The preview's demo mode was removed on 2026-12-02 (not in the PRD, no product owner approval).

## Rules and contract

| Item       | Definition                                                             |
| ---------- | ---------------------------------------------------------------------- |
| Fields     | Not applicable.                                                        |
| Uniqueness | Not applicable.                                                        |
| Listing    | Menu entries and their order are those of `auth` role access.          |
| Update     | Not applicable.                                                        |
| Deletion   | Not applicable.                                                        |
| Errors     | A failed "Sair" is reported in the frame and the user stays signed in. |

"Usuários", "Contratos e avisos", "Sincronização com o ERP" and the ERP status strip keep working inside the frame.

## Acceptance criteria

- [ ] Given a signed-in user, when any internal page opens, then the frame shows the brand, the role's menu with the current page marked, the user's name and role and "Sair".
- [ ] Given a signed-in user, when "Usuários", "Contratos e avisos" or "Sincronização com o ERP" opens, then the feature works inside the frame, below the ERP status strip.
- [ ] Given a page with no feature, when it opens, then its title and "Em construção" are shown.
- [ ] Given a dark color scheme preference, when any page opens, then it is light.
- [ ] Given 390 px, when internal pages are viewed, then there is no horizontal page scroll and no automatically detectable WCAG 2.1 A or AA violation.

## Technical constraints

- Dependencies flow from `src/app` to `src/features` to `src/shared`.
- ADR-0001 stays: identity is server state, asked again on each page, with route protection composed in `src/app`.
- No new runtime dependency.

## Context and references

- `openspec/changes/s1-04-web-authentication/specs/auth/spec.md` (role menu, destinations, sign-out, narrow viewport).
- `openspec/changes/redesign-auth-sign-in-experience/` (transitions that the frame's "Sair" uses).
- Local preview approved by João on 2026-11-30 (kept outside the repository).

## Pending decisions

None. João decided on 2026-11-30 that working features stay in the frame. The demo mode of the same preview was removed on 2026-12-02 during the pull request review.
