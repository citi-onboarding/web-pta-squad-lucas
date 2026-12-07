## Why

The web redesign approved by João (visual acceptance on 2026-12-06) starts at the internal frame: a calm, consistent structure that every page builds on, with the ERP status as the only header content, an optional dark appearance and transitions that never show a blank screen. The frame also owns the whole-page screen shown when the session cannot be checked. This change specifies the frame part of the redesign; the seven sibling changes `redesign-*` specify each page.

## What Changes

- **Workspace:** the page content sits on a rounded surface set into the navy frame and scrolls inside it.
- **Collapsible side menu:** expanded and collapsed widths, remembered choice, tooltips when collapsed, current entry with a lighter fill and an amber icon.
- **Header with the ERP status only:** every internal page, the commercial dashboard included, shows the ERP status at the top of the workspace; no breadcrumb, page name or separator, and no separate status strip (**BREAKING** for tests that look for the strip or the dashboard's own status).
- **Dark appearance:** a "Modo escuro" switch drawn as a lamp, inside the menu, remembered on the browser and applied before the first paint. Only the frame and its pages turn dark; sign-in, password creation and the session failure screen stay light. Every internal page, "Meus pedidos" included, stays readable in dark.
- **Page transition:** a move between two pages of the frame keeps the previous page on screen and cross-fades instead of showing a blank screen while the next page checks the identity.
- **Energized entrance:** the first frame after a successful sign-in is energized once, then leaves no trace.
- **Session check failure screen (BREAKING):** a whole-page screen "Não foi possível conectar" with a fixed text that no longer shows the reason (`429`, `5xx`, connection); the new attempt keeps the screen and shows that it is checking.
- **Section tabs:** tabs with one indicator that slides to the selected tab, usable by keyboard.

### In scope

The internal frame and its header, the dark appearance and its storage, the global page transition, the energized entrance, the session check failure screen, the section tabs, and the shared look tokens that every page needs to be readable in dark (including the minimum for "Meus pedidos", S2-09).

### Out of scope

- Page contents, which belong to the sibling changes `redesign-erp-sync-status`, `redesign-commercial-dashboard`, `redesign-contracts-page`, `redesign-customer-search`, `redesign-order-builder`, `redesign-document-triage` and `redesign-user-administration`.
- The ERP status texts and its details popover (`redesign-erp-sync-status`).
- The sign-in screen and its 3D sequence (`redesign-auth-sign-in-experience`).
- Other whole-page states (expired session, restricted access, 404, unexpected error): they keep their current look.
- The `429` message on the session failure screen: João chose the fixed text.
- A global typeface (Geist), a type scale and radius tokens: only planned, not approved.
- Presence ("online agora"), backend and API contract changes, gradients and decorative shadows.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `auth`: adds requirements for the workspace, the collapsible menu, the header, the dark appearance, the page transition, the energized entrance and the section tabs; modifies "Internal page frame", "Working features inside the frame" and "Light portal" (`add-internal-frame`) and "Failure messages" (`s1-04-web-authentication`). `auth` has no consolidated spec yet; see design D9 for the archive order.

## Impact

- **Business:** the same pages and rules in a new frame; a session check failure no longer tells which technical reason happened, only that the connection failed and that the session is kept.
- **Security:** only the menu state and the appearance choice are stored in the browser (`localStorage`), never a credential or personal data. The failure screen still shows no server text and never ends the session. The page transition does not change the identity guard of ADR-0001: every page still waits for its own identity check.
- **API contract:** unchanged. Consumes `GET api/v1/auth/me` as before.
- **Code:** `src/app/layout`, `src/app/router.tsx`, `src/app/routes` (identity failure, guard, role page), `src/app/connection-transition-*`, `index.html` (theme before first paint), `src/shared/components` (state page, tabs, icons), `src/shared/styles/globals.css` (tokens), the "Meus pedidos" components (tokens only) and the frame tests and e2e.
- **ADRs:** two cross-cutting decisions are planned for Consolidation (design D10).
