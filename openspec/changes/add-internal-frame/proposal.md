## Why

The internal pages are a bare menu of links above each page, far from the frame approved in the local preview.

## What Changes

- **Internal frame:** side menu with the brand, the role's entries, the user's name and role and "Sair"; stacked above the content up to 860 px. It replaces the link menu on every internal page.
- **Under construction:** pages without a feature show their title and "Em construção".
- **Light portal (BREAKING for dark mode):** the whole portal is light under any color scheme preference.

### In scope

The items above.

### Out of scope

New features on placeholder pages, API or session changes, credentials, and any demonstration or simulated sign-in. The preview's demo mode was removed from this change on 2026-12-02: it is not in the PRD and has no product owner approval. If it is wanted later, it needs its own change and ADR.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `auth`: adds the internal frame, the under-construction pages and the light portal. Requirements are added only; the role menu, destinations, refusal and sign-out rules are unchanged. `auth` has no consolidated spec yet, so archiving keeps the order recorded by the previous changes.

## Impact

- **Business:** real users get the same features in the new frame.
- **Security:** no new setting, credential or data path.
- **API contract:** unchanged.
- **Code:** `src/app` (frame) and global styles.
