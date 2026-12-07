## Context

`openspec/specs/orders` is consolidated; `s2-09-web-my-orders` adds order tracking requirements to the same capability and is not touched here. The builder lives in `src/features/orders` and is composed by `src/app/routes/order-builder-route.tsx`. The draft carries only `availableCreditCents` and `totalCents`; the limit, open and overdue amounts belong to the customer card of `src/features/customers`. The redesign is implemented in the working tree; 59 tests of this area break in cycle 0, all classified as copy or structure (`ciclo0-falhas.md`).

## Goals / Non-Goals

**Goals:** the behaviour in the delta spec with the same endpoints, autosave, credit and recovery rules.

**Non-Goals:** texts of the finance statuses, "Meus pedidos", any credit computation that decides something.

## Decisions

### D1. The application composes customer data into the builder

A feature must not import another feature, so `order-builder-route.tsx` reads the customer card query and passes the name and code to `DraftSelector`, and a `useCreditBreakdown(customerId)` hook to `DraftEditor`, which returns `{ limitCents, openCents, overdueCents }` or `undefined`. A card that cannot be read leaves the list without the name and the summary with "indisponível agora". Rejected: importing `customers` from `orders` (breaks the boundary rule); a new orders endpoint (backend change).

### D2. Projection as a pure function

`lib/credit-meter.ts` turns the amounts into shares and a rounded percentage, scaling the parts so that the bar never leaves its track; it decides nothing. The animated numbers (`use-animated-number`, `AnimatedCents`) and the change badge (`use-change-feedback`) are decorative, hidden from assistive technology, and skipped with reduced motion.

### D3. Send action always visible

The action stays in the summary with `aria-disabled` and a reason, so the person always knows what is missing. The `canSend` rule is unchanged; only its presentation changed. Rejected: removing the action (the previous behaviour, which left no explanation).

### D4. Submission picture follows the backend

`ErpCircuit` has four phases (`pending`, `confirmed`, `failed`, `unknown`) derived from the submission status and the pending recovery; it only reacts, never triggers a request. During the first send the editor is replaced by the submission screen with `submission: null`. The cycle 0 run shows one real defect here: for `SENDING` with `nextAction: "retry-send"` the scene shows "Enviando ao ERP" together with "Erro de envio", which the spec forbids ("Show an in-progress order whose recovery is available"). Green fixes `sceneOf` so that an available recovery never gets a progress scene.

### D5. Back by history

"Voltar" on the submission screen goes back in history when the portal has a previous entry (`location.key !== "default"`) and opens `/clientes` otherwise, so the person never leaves the portal.

### D6. Price review in a dialog

The review uses the shared `ModalDialog`, so focus is trapped and returns to the send action on close; closing is the same as "Voltar ao pedido".

### D7. No ADR

Local to the feature and reversible. The application-layer composition follows the existing rule of `AGENTS.md`; no new boundary is created.

## Risks / Trade-offs

- [Two reads for the customer on the builder] → the card query is cached by key, so the selector and the editor share it with the card page.
- [More product requests while typing] → 200 ms pause, 2-character minimum and previous results kept.
- [States never seen in the preview: sent with an ERP number, ERP refusal, changed prices, credit block] → covered by e2e with mocked answers and captures, as João decided.

## Migration Plan

No migration. Rollback is reverting the merge.
