## Context

See `proposal.md`. Internal pages are rendered by one component that places the ERP status strip, a link menu and the page. Identity is server state checked on each page (ADR-0001).

## Goals / Non-Goals

**Goals:** the frame of the approved preview with no change to features, identity or routes.

**Non-Goals:** restyling feature pages, a demonstration build or simulated sign-in.

## Decisions

### E1. The frame is app composition

`src/app/layout/` owns the frame, which replaces the link menu. It uses the wordmark of `features/auth` and the role names of `features/user-administration`; composing two features is what `src/app` is for, so no boundary changes. "Sair" stays inside the navigation, after the links, which keeps the menu rule of `auth` and its tests. At 860 px or narrower the user block is shown above the links by CSS order, and the links form two columns. Rejected: moving "Sair" out of the navigation as the preview markup did (changes the menu contract for no visible gain); a drawer menu.

The guard still renders nothing until each page's identity check answers, so the frame is not kept on screen between pages. Rejected: the preview's rendering of cached identity while the check is pending, which breaks ADR-0001.

### E2. One light theme

The dark `:root` colors are removed, `color-scheme: light` is declared and Tailwind's `dark` variant is bound to a `.dark` class that nothing sets, so existing `dark:` utilities become inert without editing feature files. This replaces the part of D9 of `redesign-auth-sign-in-experience` that kept the dark page. Rejected: deleting every `dark:` utility (wide diff across features for the same result).

### E3. No demonstration build

The approved preview also had a demo mode with four fictitious people and no password. It was implemented as a separate build and removed on 2026-12-02 during the pull request review: it is not in the PRD, had no product owner approval, swaps the API client and the session for the whole portal, and a demo build published by mistake would look like the real portal. Without it, no ADR is needed for this change. Rejected: keeping it behind the build setting (cross-cutting code every new page must account for, for a use nobody asked for).

## Risks / Trade-offs

- [Inert `dark:` utilities remain in features] → dead classes until a later cleanup.
- [Blank page between internal pages while identity is checked] → as before; accepted to keep ADR-0001.

## Migration Plan

No migration. Rollback is reverting the merge.
