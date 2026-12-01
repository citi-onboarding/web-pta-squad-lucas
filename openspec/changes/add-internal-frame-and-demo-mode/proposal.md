## Why

The internal pages are a bare menu of links above each page, far from the frame approved in the local preview, and showing the portal requires a running backend and real accounts.

## What Changes

- **Internal frame:** side menu with the brand, the role's entries, the user's name and role and "Sair"; stacked above the content up to 860 px. It replaces the link menu on every internal page.
- **Under construction:** pages without a feature show their title and "Em construção".
- **Light portal (BREAKING for dark mode):** the whole portal is light under any color scheme preference.
- **Demo mode:** a build made with `VITE_DEMO_MODE=true` offers, below the sign-in form, four fictitious people without password. The session is simulated, a notice says it is a demonstration, nothing calls the API, and "Usuários", "Contratos e avisos" and "Sincronização com o ERP" are "Em construção" with no ERP status strip.
- **Separation:** the normal build contains none of the demo, and a check in CI fails if it does.

### In scope

The items above.

### Out of scope

New features on placeholder pages, API or session changes, a run-time demo switch, credentials.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `auth`: adds the internal frame, the under-construction pages, the light portal and the demo mode. Requirements are added only; the role menu, destinations, refusal and sign-out rules are unchanged. `auth` has no consolidated spec yet, so archiving keeps the order recorded by the previous changes.

## Impact

- **Business:** the portal can be shown to testers and stakeholders without a backend; real users get the same features in the new frame.
- **Security:** `VITE_DEMO_MODE` is public and read at build time. The demo has no credential and no real data. A demo build must not be published as the real portal: it cannot sign anyone in against the API.
- **API contract:** unchanged. The demo adapter answers behind the existing API client interface, and its answers pass the same runtime validation.
- **Code:** `src/app` (frame, demo composition), global styles, a repository script, CI and Playwright configuration.
