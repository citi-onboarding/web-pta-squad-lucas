---
change_id: redesign-triage-order-proposal
date: 2026-12-10
status: in-progress
owners: [Benja]
tags: [web, document-triage, orders, redesign]
related_adrs: []
openspec_change: openspec/changes/redesign-triage-order-proposal/
---

# Order draft in the look of the contract proposal

## Objective

Make the order proposal of `/triagem` (S3-02) read like the contract proposal (S3-04) — same container, banner, type block, warnings card, section cards, value cards, closing blocks and save button — following the prototype approved on 2026-12-10, without changing any rule, request or text of the review beyond the layout's own.

## Change made

- **Dispatch.** `TriageProposal` gives an `order` result with an `orderProposal` the contract's container and a new order panel; an order without proposal and an `other` result keep the earlier layout untouched (notice strip, "Justificativa", "Pontos de atenção", closing "Cliente: …" line and its `footerText`).
- **Order panel.** `OrderReview` is now the whole panel, region "Rascunho do pedido": banner, "Tipo de documento", "Avisos para conferir", "Cliente", "Linhas do documento", "Itens do rascunho", "Observações", folded "Passo a passo", the statement that the agent only proposes, the first missing condition, the opening failure and "Abrir na montagem".
- **Reused from the contract panel, by extraction (contract output unchanged):** `ProposalDocumentType` (was `ContractDocumentType`), `ProposalNotes` and `ProposalSteps` (were inline in `ContractResult`), `SummaryBanner`, `CheckNote` and `SummaryCustomerCodes` (frame of `ProposalSummary`), `ProposalWarningsCard` (frame of the contract warnings), `CardSection` (frame of `ProposalSection`, with two new pictures, `lines` and `items`), and the classes `valueCard`, `proposalCard`, `sectionHeader`, `cardTitle`, `capsLabel`, `keyValue`, `smallTitle`, `linkButton`, `saveButton`, `errorBox`, `focusRing` and `entrance`.
- **Added to `proposal-styles.ts`:** `choiceRow` and `choiceControl` (radio and checkbox rows: 8 px radius, input border, navy edge and selected surface once checked), `insetBox`, `rowLabel`, `stateRow`, `stateWord`, `unavailableButton`. Added `ArrowRightIcon`.
- **Rules in `lib`:** `linkedLinesText` (banner count, singular for one line) and `alertParts` (bold label of an alert, text unchanged) in `order-review-labels.ts`; `stepLabels` moved to `lib/step-labels.ts`.
- **Removed:** `review-styles.ts`; the order's notice strip, "Justificativa", "Pontos de atenção", heading level 3 "Rascunho do pedido", "Alertas" subtitle, status dots and the sticky closing line. "Itens do PDF para incluir" in the builder keeps its two former classes inline, so it does not change.

### Deliberately left different from the contract panel

- The order region also holds "Observações", "Passo a passo" and the open action, so that the action comes last and inside the review; the contract's closing blocks sit outside its region.
- "Abrir na montagem" keeps the native `disabled` attribute and takes a track-surface look while blocked; "Salvar contrato" stays focusable with `aria-disabled`.
- The customer radios do not use the contract's `CustomerRadio`: the prototype stacks the name over the code and CNPJ, and changing `CustomerRadio` would change the contract.

### Deliberately left different from the prototype

- No "Esta linha não entra no rascunho." under a line without product: new text, outside the texts the task allows.
- "O agente apenas propõe. Nada foi salvo. O pedido só é enviado ao ERP pela montagem." stays, above the open action, because "Draft review of an order" requires it.
- "Conferência necessária ·", the "·" of "Correspondência automática · confirmado pelo CNPJ" and "Cliente confirmado pelo CNPJ:" stay in the text read by assistive technology but are not shown, so the card reads as the prototype; the state word after "·" is raised to a capital by CSS.
- The banner's second line while the customer is open is "Sem correspondência automática" (or "Sem correspondência" when not found), not the prototype's invented reason.
- Native radios follow the dark color scheme, so unchecked radios are dark grey instead of the prototype's white circles; the contract's radios behave the same.

## Resulting behavior

- Customer confirmed: the banner shows the name, code and CNPJ, "Confira os valores. Nada foi salvo." and "N de M linhas ligadas ao catálogo"; the "Cliente" card shows "Correspondência automática" with "Confirmado pelo CNPJ" in the success color.
- Customer to choose: the banner shows "Cliente a escolher" and "Sem correspondência automática" with no count; the card is the "Escolha o cliente" group with "Sem correspondência automática" in the attention color; "Avisos para conferir" says "Escolha o cliente para ver os alertas."; "Escolha o cliente." stands above the unavailable "Abrir na montagem". After a choice the banner shows the chosen customer and the count.
- Customer not found: the banner shows "Cliente não encontrado" and "Sem correspondência".
- Each line is a card with "Linha N" and its state at the right in words: success color for "Ligado ao catálogo", attention color and tinted card for "Escolha o produto", "Unidade diferente" and "Quantidade não lida", error color and card for "Sem produto no catálogo" and "Produto inativo"; the linked product sits in an inset box with "Quantidade: N".
- Each draft item is a card labelled "Item N" with "<code> · quantidade <n>" in large type, the sum and "Confirmo a soma" when needed.
- Alerts are listed in "Avisos para conferir" with their label in bold.
- The opening failure is an error box announced as an alert; while opening, the button stays amber, dimmed, with a turning mark (still with reduced motion).
- The parts enter one after another as in the contract panel; with reduced motion nothing moves.
- The contract panel, an order without proposal and an `other` result look as before.

## Impact

- **Routes and flows:** `/triagem` only; the opening of the draft, the requests and the builder are unchanged.
- **Copy (breaking for tests):** for an order with proposal, "Justificativa", "Pontos de atenção", the notice strip and the closing customer line are gone; "Rascunho do pedido" is a level 2 heading; the alerts list is named "Avisos para conferir"; new texts "Cliente a escolher", "Cliente não encontrado" (banner), "N de M linhas ligadas ao catálogo" and "Item N".
- **API contract, dependencies, environment:** unchanged. No external impact.
- **Risk:** the sticky open action floats over the lines while the panel scrolls, as the contract's save bar does.

## Validations executed

Run on 2026-12-10, Windows 11, Node 24.22.1 (the repository asks for 22), pnpm 12.5.1, on a local branch based on `31ee472` (`develop` plus one unrelated customer-card commit), working tree not committed.

| Command                                                                                                     | Result                                                                                                                                                                                                                                                                                                                                       |
| ----------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm exec vitest run src/features/document-triage src/app/triage-order-draft.test.tsx` (before any change) | 36 files, 870 of 870 passed                                                                                                                                                                                                                                                                                                                  |
| Red: `pnpm exec vitest run …/order-review-screen.test.tsx …/order-review-labels.test.ts`                    | 21 failed (missing heading level 2, list "Avisos para conferir", banner, sections, `linkedLinesText` and `alertParts` not functions), 25 passed                                                                                                                                                                                              |
| Green: the same two files                                                                                   | 46 of 46 passed                                                                                                                                                                                                                                                                                                                              |
| `pnpm exec vitest run src/features/document-triage src/app`                                                 | 76 files, 1668 of 1668 passed                                                                                                                                                                                                                                                                                                                |
| `pnpm exec openspec validate redesign-triage-order-proposal --strict --no-interactive`                      | `Change 'redesign-triage-order-proposal' is valid`                                                                                                                                                                                                                                                                                           |
| `pnpm format:check`                                                                                         | Failed on 819 files, the whole repository: this Windows checkout has CRLF endings (`core.autocrlf=true`) and Prettier expects LF; no file differs in content                                                                                                                                                                                 |
| `pnpm exec prettier --check --end-of-line auto .`                                                           | `All matched files use Prettier code style!`                                                                                                                                                                                                                                                                                                 |
| `pnpm verify`                                                                                               | `tsc --noEmit` and `eslint .` clean; Vitest 2451 of 2452, the failure in `src/app/user-administration-review.test.tsx` (outside this change), which passed 24 of 24 when run alone; verify stops there                                                                                                                                       |
| `pnpm spec:validate`                                                                                        | 30 passed, 0 failed                                                                                                                                                                                                                                                                                                                          |
| `pnpm skills:check`                                                                                         | 7 `citi-*` skills mirrored, 6 `openspec-*` skills in both targets                                                                                                                                                                                                                                                                            |
| `pnpm test:coverage`                                                                                        | 157 files, 2452 of 2452; all files 85.14 % statements, 93.11 % branches, 91.26 % functions, 85.51 % lines                                                                                                                                                                                                                                    |
| `VITE_API_URL=http://127.0.0.1:1/ pnpm build`                                                               | built; Vite warns about chunks above 500 kB, as before                                                                                                                                                                                                                                                                                       |
| `VITE_API_URL=http://127.0.0.1:1/ pnpm exec playwright test e2e/triage-order-draft.spec.ts`                 | 4 of 4 (the flow to the builder, axe in light and dark with the customer to choose and after choosing, no sideways scroll at 390 px)                                                                                                                                                                                                         |
| `VITE_API_URL=http://127.0.0.1:1/ pnpm test:e2e`                                                            | 325 passed, 7 failed in 11.7 min, none in the triage specs. Rerun alone, `dashboard` (2), `erp-sync-runs` (1–2), `review-fixes` (1) failed again and `internal-frame` failed at another width; on a copy of `HEAD` (`31ee472`, `git archive`) `dashboard`, `erp-sync-runs` and `review-fixes` fail the same way, so they predate this change |

**TDD deviation, declared.** The owner asked for one continuous run without pauses, so the Red, Green and Refactor phases followed each other without the confirmation `AGENTS.md` asks for between phases. The Red run above was taken before any production code.

**Visual evidence.** Captured with Playwright against the dev server, every API answer simulated in the browser (no backend, no model provider), reduced motion, 1440 × 900 and 390 × 844, light and dark, the window and the whole panel: seven states (all lines linked, a line to choose, a line without product, alerts, customer to choose, opening failure, contract), before and after — 112 captures, kept outside the repository with the capture script (`evidencias-redesign-triage-order-proposal/antes`, `/depois` and `/captura`). The eight contract captures are byte-identical before and after.

## Related artifacts

- Proposal: [`proposal.md`](../../openspec/changes/redesign-triage-order-proposal/proposal.md)
- Delta spec: [`specs/document-triage/spec.md`](../../openspec/changes/redesign-triage-order-proposal/specs/document-triage/spec.md)
- Design: [`design.md`](../../openspec/changes/redesign-triage-order-proposal/design.md)
- Tasks: [`tasks.md`](../../openspec/changes/redesign-triage-order-proposal/tasks.md)
- ADR: Not applicable. The change restyles one panel of one feature by reusing that feature's own classes and components; it touches no system boundary, data contract, dependency, provider or security invariant, and is reversible by a revert.

## Usage

Not applicable: the panel appears on `/triagem` for an order with a proposal, as before.

## Implementation notes

- Archive after `s3-02-web-triage-order-draft` and `s3-04-web-contract-proposal`, whose requirements this change modifies.
- `e2e/triage-order-draft.spec.ts` now waits for the entrance animations before axe, as `e2e/contract-proposal.spec.ts` does, because a part still fading in reports a lower contrast.
- The backend's simulated triage model exists only in its tests (`create-app.ts` accepts a simulated client); there is no runtime switch, so the screens were checked with the API simulated in the browser, as the e2e suite does.
