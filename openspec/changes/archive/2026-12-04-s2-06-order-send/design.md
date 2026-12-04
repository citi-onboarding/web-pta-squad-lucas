## Context

The builder on `develop` at `53fe9d6` includes the S2-04 flow that autosaves the order and checks live credit without dispatching it. The web has a 10-second default request timeout with per-request overrides. For the new send flow, the backend owns the persisted draft revision, price confirmation, dispatch lease and recovery eligibility.

## Goals / Non-Goals

**Goals:** Preserve the editor and autosave contract, show submission outcomes on the current order URL, and keep the interaction usable with a keyboard at 390 px.

**Non-Goals:** A new route or screen for S2-09, client-side ERP access, or background submission from the browser.

## Decisions

1. **Order-scoped queries.** Read `GET /api/v1/orders/:id/send` through the injected API client and validate the result with Zod. Use the existing session-scoped query keys with the order ID. Reset visible state on session or order changes. Status reads cover reopening an order that has already left `DRAFT`. During editing, keep the saved item response authoritative for the content and revision being reviewed. Reading only the editable draft would lose the submission result after a reload.
2. **Explicit mutation.** Gate the existing send action on a nonempty, saved, credit-released draft. Submit `POST /api/v1/orders/:id/send` with the saved `draftRevision` and optional `priceConfirmationId`. Use a 30-second timeout for this mutation, disable duplicate activation, and disable automatic mutation retries. Use the existing autosave guard so the action submits only the last displayed saved revision. On timeout or malformed mutation response, read the latest server state. Poll while the status is `SENDING` and its next action is `wait`. Stop on an actionable state or loss of access. Selecting “Tentar de novo” for a non-draft state calls the same POST with an empty body. The backend distinguishes `retry-send` from `reconcile`, so the browser never guesses whether dispatch is safe.
3. **Price review and draft conflicts.** Refresh the saved draft after a price conflict. Present “Preços mudaram no ERP” with the old and new unit prices, the new total, “Voltar ao pedido” and “Confirmar novos preços e enviar”. Use the server's confirmation ID and the revision that produced the displayed review. Read pending confirmation on reentry, and refresh the review if editing or a new ERP price invalidates it. Handle credit and item conflicts using structured problem codes. Show the limit from the current ERP block and hide the synchronized amount until the saved draft changes. Map known codes to Portuguese and provide a concise fallback. Browser-only storage for the confirmation would lose it after reload.
4. **Submission feedback.** Use “Enviando ao ERP…” while pending and show the ERP number and final ERP amount on an accepted result. Show “Erro de envio” and “Tentar de novo” for recoverable failures. Use “Não foi possível confirmar o envio ao ERP” for an uncertain result. When the server reports a price discrepancy, show the difference and the reviewed amount for comparison, with the ERP amount as final, including when the difference is zero. The provisional flow has no automatic repeat of an uncertain POST, so the prototype's attempt counter and unconfirmed assertions about whether an order exists are omitted. Announce status using the existing accessible patterns and handle modal focus and dismissal with the existing dialog primitives.

## API payloads

The draft detail and item-save responses carry `draftRevision` as a nonempty opaque string. Use `{ draftRevision, priceConfirmationId? }` when submitting a draft and `{}` for a recovery action after the order leaves `DRAFT`. Treat the optional confirmation ID as an opaque string.

GET and successful POST return the same submission snapshot.

| Field                | Wire type                                                                                                                                                                                                                                                                     |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `orderId`            | UUID string                                                                                                                                                                                                                                                                   |
| `status`             | `DRAFT`, `SENDING`, `SEND_ERROR`, `SENT_TO_ERP`, `CREDIT_BLOCKED`, `AWAITING_FINANCE`, `APPROVED` or `REJECTED`                                                                                                                                                               |
| `draftRevision`      | Nonempty opaque string in `DRAFT`, otherwise null                                                                                                                                                                                                                             |
| `erpOrderNumber`     | Integer or null                                                                                                                                                                                                                                                               |
| `reviewedTotalCents` | Integer                                                                                                                                                                                                                                                                       |
| `erpTotalCents`      | Final integer amount for an ERP-accepted order, otherwise null                                                                                                                                                                                                                |
| `erpPriceDiffers`    | Boolean                                                                                                                                                                                                                                                                       |
| `nextAction`         | `none`, `wait`, `retry-send` or `reconcile`                                                                                                                                                                                                                                   |
| `priceChange`        | Null or `{ confirmationId, items, totalCents }`. The ID is an opaque string, and each item contains a UUID `productId` and integer `oldUnitPriceCents` and `newUnitPriceCents`. The total is an integer.                                                                      |
| `outcome`            | Null or an object with the latest applicable `code` from the table below and the structured fields defined for that code.                                                                                                                                                     |
| `history`            | Array of `{ previousStatus, nextStatus, actorId, occurredAt, reason }`. Each entry accepts nullable `priceDifference` with integer `reviewedTotalCents`, `erpTotalCents` and `differenceCents`. This flow consumes the status snapshot and leaves history rendering to S2-09. |

Map Problem Details by the final code in the exact `urn:distrilux:problem:<code>` type. Treat `outcome.code` from status reads the same way. The problem response carries structured fields at the top level. A successful edit clears obsolete credit and item outcomes while retaining any current price review.

| HTTP | Code                     | Builder handling                                                                                                                                                                 |
| ---- | ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 409  | `order-draft-changed`    | Reload the editable draft and review again.                                                                                                                                      |
| 409  | `order-not-editable`     | Read submission status and explain why the editor is unavailable when outside the send flow.                                                                                     |
| 409  | `order-price-changed`    | Open the pending review using `priceChange`.                                                                                                                                     |
| 409  | `order-credit-blocked`   | Use `creditDecision` to show the S2-04 customer-status or available-limit block.                                                                                                 |
| 409  | `order-items-invalid`    | Use each `{ code, productId }` in `violations`. Map `empty`, `too-many-items`, `quantity-out-of-range` and `product-unavailable`. A null product ID denotes a draft-level issue. |
| 409  | `order-erp-refused`      | Show a generic definitive refusal. The provisional integration treats undocumented ERP responses as uncertain.                                                                   |
| 503  | `order-send-unavailable` | Show the recoverable pre-dispatch failure. A status of `retry-send` offers retry.                                                                                                |
| 503  | `order-send-uncertain`   | Show “Não foi possível confirmar o envio ao ERP”. A status of `reconcile` offers consultation.                                                                                   |

## Risks / Trade-offs

- A status read can race with a save or a submission response. Key state by the session and order, render the latest active request result and compare the draft revision before using a conflict or price review.
- A timeout while sending can precede the backend's final result. Read the persisted state and keep further mutations tied to explicit user actions.
- The web requires both new operations. Deploy the backend and migration before the updated web builder. The previous builder remains compatible with the backend draft and credit check endpoints.
