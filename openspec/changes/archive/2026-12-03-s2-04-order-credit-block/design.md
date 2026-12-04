## Context

The S2-01 editor loads a saved draft through TanStack Query and updates it after a successful serialized autosave. The backend change adds a credit decision to both responses. The team selected the “Crédito liberado” status for the period before S2-06 delivers the submission action.

## Goals / Non-Goals

**Goals.** Render the server's credit reason beside the matching amounts, preserve the saved-order semantics during edits and leave a clear integration point for S2-06.

**Non-goals.** S2-06 owns the submit button, its request and its result states. The web consumes the credit decision from the orders API.

## Decisions

### Use the decision from the saved draft

Extend the `orders` response decoder to validate the `creditDecision` discriminator and its variant fields:

| `kind`                | Additional required field                                       |
| --------------------- | --------------------------------------------------------------- |
| `allowed`             | None                                                            |
| `customer-not-active` | `customerStatus` with value `BLOCKED`, `INACTIVE` or `PROSPECT` |
| `insufficient-credit` | `excessCents` as a positive integer                             |

Read the decision with `totalCents` and `availableCreditCents` from the same saved response. Use the current query and autosave update path. A separate query or a browser recalculation could show the wrong reason or mix values from different snapshots. When a save is pending or fails, the amount and decision still correspond to the last acknowledged snapshot and the existing save status explains the pending edit.

### Explain the result beside the amount comparison

Keep the credit comparison and its reason together in the existing editor. Drafts with `sellerId: null` render the same decision. Use “Crédito liberado” for `allowed`. For `customer-not-active`, show the localized status as the reason for the block. For `insufficient-credit`, label the excess in reais alongside the saved total and available credit. Announce changes accessibly and make the text sufficient without color. Keep the editor usable at 390 px.

Render the release as a status message. An inert “Enviar ao ERP” button would offer an action that the current release cannot take. When S2-06 adds the action in the reserved area, it can use the displayed decision for local eligibility and get a fresh backend decision when submitting.

## Risks / Trade-offs

- The displayed result describes the latest saved draft and the synchronized customer data used for that response. The autosave indicator explains when the editor contains newer changes. S2-06 verifies the result with current ERP data at submission.
- The updated decoder requires the new decision. Deploy the backend change before the web build to keep draft reads and autosaves available.

## Migration Plan

Deploy after the matching backend responses are available. For rollback, restore the earlier web build before removing the backend field.
