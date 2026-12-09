## Why

The squad lead validates deliveries with the client through the CITi homologation panel. Its "Abrir a versão de teste" button opens the deployed portal with an access token in the link (`#citi=<token>`), and a script served by the panel reads it and draws the CITi side panel. The portal never loads that script, so the deployed portal opens without the panel.

## What Changes

- The portal loads the CITi homologation script (`https://painel-citi-production.up.railway.app/homologa/v1.js`) only when the tab was opened through the panel link: the address carries `#citi=<token>`, or the tab already holds the token the script stores in its session storage.
- A normal visit, such as a seller in production, makes no request to the panel and runs none of its code.
- The script loads after the page, and a failure to load it never affects the portal.

## Capabilities

### New Capabilities

- `citi-homologation`: loading the CITi homologation panel only for tabs opened by the panel link.

### Modified Capabilities

None.

## Impact

- **Security:**
  - A third-party script runs in the portal's origin only for tabs opened by the panel link.
  - The script was read before this change. It reads no cookie, `localStorage`, form or page content, does not wrap `fetch`, and sends to its own origin only what the person types in the panel.
  - Loading it only on demand limits the exposure if the panel's file changes.
- **API contract:** none. No backend change.
- **Environment variables:** none. The panel address is fixed in `index.html`.
- **Delivery:** `index.html` gains a small inline loader next to the theme script. The nginx configuration has no Content Security Policy, so nothing else changes.
- **Documentation:** `docs/changes/citi-homologation-panel.md` before archiving.

### In scope

The conditional loader and its end-to-end tests.

### Out of scope

- The panel's own behavior and server.
- A Content Security Policy for the portal.
- Making the panel address configurable per environment.
