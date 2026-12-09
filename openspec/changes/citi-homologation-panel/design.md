## Context

The CITi homologation panel opens the deployed portal with `#citi=<token>` in the address. Its script, `homologa/v1.js`, validates the token with `/^[A-Za-z0-9_-]{20,128}$/`, stores it in session storage under `citi-hom:token`, removes it from the address with `history.replaceState`, and draws a side panel in a Shadow DOM. Without a token it exits at once. The panel's team suggested a fixed `<script src=… defer>` tag in `index.html`.

## Goals / Non-Goals

**Goals:** the panel appears for tabs opened by its link; other visits never download or run it.

**Non-Goals:** a Content Security Policy; changing the panel; a per-environment address.

## Decisions

### D1. An inline loader in `index.html` instead of a fixed tag

A fixed tag would make every visit, including sellers in production, download and run a file served by another origin, which can change at any time. The loader reads the address hash and session storage with the same token rule as the script, and only then appends `<script src=… defer>` to `<head>`. The script computes its own origin from `document.currentScript` or from a `script[src*="/homologa/v1.js"]` selector, and both work for an appended script.

Rejected alternatives:

- **Fixed tag, as suggested:** simplest, but exposes every visit.
- **Loading it from the React application:** it would wait for the bundle and tie a delivery-only concern to `src/app`, while the panel must appear even when the application fails to start.

### D2. Session storage counts, so a reload keeps the panel

The script removes the token from the address after storing it. Without reading `citi-hom:token`, a reload of the same tab would lose the panel. The read is wrapped in `try`, like the theme script, so a browser that refuses storage simply gets no panel.

### D3. Fixed address

The panel has one production address. A `VITE_*` variable would add configuration for no current need. A future second address is a one-line change.

## Risks / Trade-offs

- **Panel file changes:** the portal does not pin the panel's file. Only tabs opened by the panel link are exposed, and the link is shared only with the client during homologation.
- **Token readable by page scripts:** the token in session storage is readable by any script of the portal. It grants access to the homologation panel only, not to the portal.

## Migration Plan

Deploy the web as usual. Rollback removes the loader. Nothing is stored server-side.
