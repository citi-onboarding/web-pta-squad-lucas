## Context

See proposal.md for the motivation. `TriageProposal` dispatches the result panel: a contract result renders `ContractResult` (S3-04, restyled in its design D18 to D21) and every other result renders one plain layout, in which `OrderReview` (S3-02) is a ruled block with its own style constants (`review-styles.ts`). The contract's look lives in `proposal-styles.ts` and the `--proposal-*` tokens of `globals.css`, in light and dark. The prototype approved on 2026-12-10 (three screenshots: light with pending lines, dark with pending lines, light with the customer still to be chosen) is the target; the contract panel is the reference for every class, token and motion.

## Goals / Non-Goals

**Goals:**

- The order panel uses the contract panel's container, banner, type block, warnings card, section cards, value cards, notes card, folded steps, save button style, error box, focus ring and staggered entrance, by reusing the same classes and components.
- The contract panel renders the same DOM and classes as before.
- No rule, request, callback, role or keyboard behavior of the review changes.

**Non-Goals:**

- Restyling an order without proposal or an `other` result.
- Restyling "Itens do PDF para incluir" in the order builder.

## Decisions

### D1. Dispatch by proposal, not by classification

`TriageProposal` renders the new order layout only for `classification === "order"` with an `orderProposal`; an order without proposal and an `other` result keep the current layout (notice strip, "Justificativa", "Pontos de atenção", closing customer line, and its `footerText`, which is therefore kept). Both proposal layouts share one container: the contract's (`lg:overflow-y-auto`, page scroll on a narrow screen). Rejected: restyling every non-contract result, because the task excludes the other-document state.

### D2. Share the contract pieces by extraction, without changing their output

- `ContractDocumentType` moves to `proposal-document-type.tsx` as `ProposalDocumentType`, unchanged.
- The notes card and the folded steps of `ContractResult` move to `proposal-closing.tsx` (`ProposalNotes`, `ProposalSteps`, and the step labels, also used by the plain layout), with the stagger index as a prop.
- `ProposalSummary`'s frame, heading and note area become `SummaryBanner` and `CheckNote` in `proposal-summary.tsx`; `ProposalSummary` composes them.
- The warnings card frame of `WarningSummary` becomes `ProposalWarningsCard` in `proposal-warnings-card.tsx`.
- `SectionBar` takes a picture key that adds "lines" and "items" to the four contract keys; `CardSection` is the section card with any title, and `ProposalSection` composes it.

Each extraction keeps the elements, classes, attributes and order the contract rendered. Rejected: copying the markup into the order files (two sources of one look), and a cross-cutting shared component under `src/shared` (only this feature uses it).

### D3. Customer words kept, presented as the prototype

The prototype shows "Correspondência automática" with "Confirmado pelo CNPJ" at the right, and "Escolha o cliente" with "Sem correspondência automática" at the right. The texts of the spec are kept in the DOM: the part after "·" is shown at the right with its first letter raised by CSS, the "·" and the lead-in "Cliente confirmado pelo CNPJ:" stay as text for assistive technology only, and "Conferência necessária ·" likewise. For `needs_choice` the card is the `fieldset` and its legend "Escolha o cliente" is the card's label, so the group keeps its name. Rejected: changing the strings (the task forbids text changes outside the layout's own), and keeping the visible "Cliente confirmado pelo CNPJ:" (absent from the prototype).

### D4. State tones

Line states: "Ligado ao catálogo" in `proposal-success` on a default card; "Escolha o produto", "Unidade diferente" and "Quantidade não lida" in `proposal-attention-ink` on the attention card (`proposal-check-*`); "Sem produto no catálogo" and "Produto inativo" in `proposal-error` on the error card. Customer: confirmed in `proposal-success` on a default card; choice and not found in `proposal-attention-ink` on the attention card, as the contract marks a customer that is not confirmed. No dot anywhere but the banner's single amber dot.

### D5. Controls

Customer and product radios and the "Confirmo a soma" checkbox use one row style added to `proposal-styles.ts` (`choiceRow`, `choiceControl`): 8 px radius, the proposal input border, a navy border (`brand-navy`, light ink in dark) with `surface-selected` once checked, the proposal focus ring, quick color transitions only with motion allowed. The contract's `CustomerRadio` keeps its own classes, so its look does not change.

### D6. Open action

"Abrir na montagem" uses `saveButton` with an arrow picture, and sits in a sticky bar at the bottom right, as "Salvar contrato". It keeps the native `disabled` attribute (behavior and tests rely on it): while blocked it takes the track surface and muted ink; while opening it stays amber at 75 % with the proposal spinner, which turns only when motion is allowed. The opening failure uses `errorBox` with `role="alert"`. The statement that the agent only proposes (required by "Draft review of an order") and the first missing condition sit above it, muted and aligned right.

### D7. Banner line count

`linkedLinesText(linked, total)` in `lib/order-review-labels.ts` writes "N de M linhas ligadas ao catálogo" (singular for one line). `linked` is the number of lines not left out of the draft by `buildOrderReview`, so it follows the choices.

### D8. Removed pieces

`review-styles.ts` is deleted; "Itens do PDF para incluir" keeps its two classes inline, so the builder does not change. `OrderReview` becomes the whole order panel and the plain layout loses nothing it still uses.

## Risks / Trade-offs

- [Visually hidden words ("Conferência necessária ·", "Cliente confirmado pelo CNPJ:") differ from what a sighted reader sees] → they repeat what the visible label says; recorded as a deliberate difference.
- [The sticky disabled button floats over the lines while scrolling] → same as the contract's save bar; the blocker reason is at the end of the panel.
- [Extractions could change the contract panel] → the contract tests run unchanged and before/after screenshots of the contract are compared.

## Migration Plan

Not applicable: presentation only, no data or API change; rollback is a revert.
