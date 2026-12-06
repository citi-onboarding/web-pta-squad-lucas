---
change_id: s3-04-web-contract-proposal
date: 2026-12-06
status: in-progress
owners: [Benja]
tags: [document-triage, contracts, triage-agent]
related_adrs: []
openspec_change: openspec/changes/s3-04-web-contract-proposal/
---

# Contract proposal and registration on the triage screen

## Objective

Let the sales manager register a supply contract from its PDF: the triage screen shows the registration proposal computed by the backend, the manager corrects it, and nothing is stored until the manager saves it (F20, US-020, `RN-10`, `RN-19`).

## Change made

Specification phase only; no production code or test exists yet. Planned, as specified in the OpenSpec change:

- For a document classified as a contract, the triage screen shows the proposal (number, customer, start, end, notice days, notice deadline, automatic renewal, amendment flag, payment terms, minimum monthly volume) with dates as `dd/mm/aaaa`, the document text behind each value, the amendments, and the warnings.
- A `MANAGER` gets an editable form with a customer choice (proposal options or the triage feature's own customer search) and "Salvar contrato", which sends one `POST /api/v1/contracts`. A `SELLER` sees the proposal read-only.
- Every registration outcome is handled with the form kept filled; a successful save refreshes the contracts list through `src/app`.
- A manager with unsaved corrections is asked before leaving, choosing another file, or sending again.

Decisions D1 to D17, conflicts K1 to K5, and open questions Q1 to Q12 are recorded in the design and await the owner's review (task 1.3).

## Resulting behavior

Not applicable yet: nothing is implemented. The expected behavior is the `document-triage` delta specification of this change.

## Impact

- **API:** consumes `contractProposal` of `POST /api/v1/triage` and the new `POST /api/v1/contracts` of the backend change `s3-04-triage-contract-proposal`, and reuses `GET /api/v1/customers?q=`. The web must be deployed after the backend.
- **Security:** document texts are shown as plain text; server text is never shown; the backend enforces the manager-only rule.
- **Code (planned):** `src/features/document-triage`, a shared calendar-day helper in `src/shared/lib` also used by `src/features/contracts`, `src/app/routes/triage-route.tsx`. No new dependency or environment variable.

## Validations executed

Run on 2026-12-06, specification phase:

| Command                                                                             | Result |
| ----------------------------------------------------------------------------------- | ------ |
| `pnpm exec openspec validate s3-04-web-contract-proposal --strict --no-interactive` | valid  |
| `pnpm exec prettier --check --end-of-line auto` on the files of this change         | passed |

Tests, typecheck, lint, coverage, build, and the browser flow: not applicable yet, because no code exists; they are recorded in the Consolidation phase (task 7.1).

## Related artifacts

- [Proposal](../../openspec/changes/s3-04-web-contract-proposal/proposal.md)
- [Specification](../../openspec/changes/s3-04-web-contract-proposal/specs/document-triage/spec.md)
- [Design](../../openspec/changes/s3-04-web-contract-proposal/design.md)
- [Tasks](../../openspec/changes/s3-04-web-contract-proposal/tasks.md)
- Backend change: `s3-04-triage-contract-proposal` (repository `backend-pta-squad-lucas`, branch `S3-04-triage-contract-proposal`).
- ADR: Not applicable so far; re-evaluated at closure (design D17).

## Usage

Not applicable yet. Once implemented: sign in as a manager, open "Triagem de documentos", send a contract PDF, check and correct the proposal, and select "Salvar contrato".

## Implementation notes

- Saving one of the six sample contracts in a seeded database answers `409`; use a number that is not seeded.
- Follow-up planned in design D4: promote one customer picker after a second feature needs it, and remove the triage feature's copy of the search.
