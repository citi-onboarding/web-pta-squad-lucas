# Architecture Decision Records

Architecture Decision Records capture consequential technical choices that future contributors need to understand.

## When to create an ADR

Create an ADR when a decision changes a durable system boundary or data contract, introduces a significant dependency or infrastructure provider, establishes a security/privacy/compatibility invariant, or resolves a recurring disagreement whose context would otherwise be lost.

Skip it for routine implementation details, formatting choices, or a local and reversible change without a real trade-off — record that instead in `docs/changes/<change-id>.md`, with `Not applicable` and the rationale. Always make this evaluation explicit in the change summary before archiving an OpenSpec change.

## Creating an ADR

1. Copy `docs/templates/adr.md`.
2. Assign the next sequential four-digit number with a kebab-case title (e.g. `0001-authentication-strategy.md`).
3. Link the ADR to its OpenSpec change and change summary when applicable.
4. Complete every mandatory section; use `Not applicable` instead of removing one.

## Status and lifecycle

`Proposed` → `Accepted` (or `Rejected`). An accepted ADR can later become `Deprecated` or `Superseded`. Never rewrite an accepted ADR to erase history — create a new one and link both records instead.

## Index

| Number                                                       | Title                                                                                                                                             | Status     | Superseded by |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ------------- |
| [0008](0008-page-transitions-by-wrapping-router-navigate.md) | Cross-fade between internal pages by wrapping `router.navigate` in a view transition                                                              | Proposed   | —             |
| [0007](0007-dark-appearance-scoped-to-the-internal-frame.md) | Offer a dark appearance only inside the internal frame, through semantic tokens set before the first paint                                        | Proposed   | —             |
| [0006](0006-render-documents-with-pinned-pdfjs.md)           | Render triage documents in the portal with a pinned `pdfjs-dist`                                                                                  | Proposed   | —             |
| [0005](0005-sign-in-transition-above-the-router.md)          | Cover the sign-in reveal from above the router and load Three.js only for the sign-in scene                                                       | Proposed   | —             |
| 0004                                                         | [Hold the provisional admin token in memory only](0004-provisional-in-memory-admin-token.md)                                                      | Superseded | 0001          |
| 0003                                                         | [Place the ERP sync badge in its feature and provide the API client through context](0003-erp-sync-feature-placement-and-api-client-provision.md) | Proposed   | —             |
| [0002](0002-invitation-link-token-handling.md)               | Invitation link token in the URL fragment, never kept by the browser                                                                              | Proposed   | —             |
| [0001](0001-web-session-identity-and-route-protection.md)    | Session identity as server state and route protection composed in `app`                                                                           | Proposed   | —             |

<!--
Add one row per ADR, newest first.
Status values: Proposed · Accepted · Rejected · Deprecated · Superseded
Leave "Superseded by" as — unless the ADR was replaced.
-->
