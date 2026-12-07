## Context

The document-triage feature sends the PDF, validates the answer with Zod (`types/triage.ts`), and shows the result beside the PDF (`triage-proposal.tsx`, `triage-screen.tsx`). The customer choice already lives in screen state. The orders feature owns the builder (`/pedidos/:id/editar`, `OrderBuilderRoute` in `src/app`) and its own endpoint functions. A feature cannot import another feature (`AGENTS.md`). The backend change `s3-02-triage-order-draft` defines `orderProposal` (its design D6).

## Goals / Non-Goals

**Goals:** review, choose, confirm sums, and open the draft without touching the builder's behavior; keep every business rule on the backend except the grouping of user choices.

**Non-Goals:** quantity editing or product search in the review; storing pending lines; any ERP call.

## Decisions

### D1. Own endpoint functions in the triage feature

`api/order-draft.ts` in document-triage calls `POST /api/v1/orders` and `PUT /api/v1/orders/{id}/items` with the injected `ApiClient` and validates the answers with local schemas (only the fields used: the draft id). Rejected: importing `features/orders/api/order-endpoints.ts`, which breaks the feature boundary; promoting it to `src/shared`, which moves a feature's API out of its feature for one caller.

### D2. A pure review model

`lib/order-review.ts` derives, from `orderProposal`, the product choices, and the confirmed sums: the items to send, the grouped sums with their lines, the lines left out, the visible alerts for the current customer, and what blocks "Abrir na montagem". Components only render it, so each rule is tested without the DOM. This is the only place where a rule (grouping of chosen products) mirrors the backend (backend design D8).

### D3. One mutation for create and items

A TanStack mutation runs create then items in sequence. The draft id comes from `crypto.randomUUID()` once per review and is kept in a ref, like the builder's draft selector, so a retry is a replay on the backend. The mutation's pending state drives "Abrindo…" with a minimum visible duration, following the project rule for action feedback, except with reduced motion. The id is kept with the customer it was made for and renews when the customer changes, because the backend answers `409` to the same id with another customer. A refused session (`401`) shows no failure message. The file choice and "Reanalisar" stay disabled while the draft opens, so a new review cannot start under a running request.

### D4. Pending lines through navigation state

On success the screen navigates to `/pedidos/{id}/editar` with the pending lines in React Router's location state. `OrderBuilderRoute` (app layer, which may compose features) reads that state, validates it with the triage feature's schema, and renders the triage feature's pending-lines section above the builder. The route reads the state once, keeps it in local state, and replaces the history entry's state with `null`, because the browser keeps `history.state` across a reload; this is what makes the list disappear after a reload, as the spec requires. The triage screen reports success through an `onDraftOpened(id, pendingLines)` callback, and the navigation itself happens in `src/app`, which owns routing. Rejected: a query parameter (leaks document text into the URL and history) and session storage (outlives the visit and needs cleanup).

### D5. Money and line numbers

Amounts are formatted with the existing BRL formatter of the feature or a local `Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" })`. Line numbers shown to the user are the backend zero-based `lineIndex` plus one.

## Risks / Trade-offs

- [Over-limit alert uses only lines linked by the backend] → the builder recomputes credit on every save (S2-04); the alert text says "itens ligados".
- [Item request fails after creation] → the retry replays creation with the same id and sends the items again; a seller who leaves meanwhile finds an empty draft in the builder's draft list.
- [Conflicts with the redesign branch and S3-04 on the same screen] → whichever merges second reconciles; the new parts live in new files to keep the conflict small.

## Migration Plan

No migration. The new field is optional to the screen: with `orderProposal` `null` the result looks as before.
