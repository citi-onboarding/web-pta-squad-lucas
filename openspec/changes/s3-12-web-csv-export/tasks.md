The task owner asked for the three TDD phases in one run, with no pause between them and with real command output for each. This replaces, for this change only, the confirmation stop of AGENTS.md at the end of each phase; the evidence rule is unchanged. Unit and screen tests run with `pnpm exec vitest run <files>`; the end-to-end flows with `VITE_API_URL=http://127.0.0.1:1/ pnpm exec playwright test e2e/customers.spec.ts e2e/my-orders.spec.ts`.

## 1. SDD — Specification

- [x] 1.1 Read AGENTS.md, `openspec/config.yaml`, the citi skills, the customers and orders features, the API client, the routes and the role access
- [x] 1.2 Write `proposal.md`, `design.md`, `specs/customers/spec.md`, `specs/orders/spec.md` and this task list, and run `pnpm exec openspec validate s3-12-web-csv-export --strict --no-interactive`

## 2. Red

- [x] 2.1 The developer writes the tests before any production code: the address builder (`src/shared/lib/api/create-api-url.test.ts`), the link component (`src/shared/components/__tests__/export-link.test.tsx`), the customers screen (`src/app/customers-export.test.tsx`), the orders screen (`src/app/my-orders-export.test.tsx`), and one Playwright case per screen in `e2e/customers.spec.ts` and `e2e/my-orders.spec.ts`, each with axe
- [x] 2.2 Run them and record that they fail for the right reason: a missing module or a missing link, not a typo or the test setup (28 of 38 failed on a missing link, a missing function or a missing module; 10 passed as guards; the three end-to-end cases failed on the missing link; evidence in `docs/changes/s3-12-web-csv-export.md`)

## 3. Green

- [x] 3.1 Add the address builder, the link component, the two address functions and the two renderings of design D1 to D4, with no behavior beyond the specs
- [x] 3.2 Run the same tests and record that they pass (42 of 42 and 5 of 5 end-to-end; three of the tests written in Red were corrected for faults of their own, listed in the change document)

## 4. Refactor

- [x] 4.1 Remove duplication and tidy names without changing behavior; rerun the same tests, `pnpm typecheck` and `pnpm lint` and record that they stay green (the row that held the link moved to the shared component; 309 of 309, 32 of 32 end-to-end, typecheck and lint exit 0)

## 5. Consolidation and verification

- [x] 5.1 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build`, the two Playwright files and `pnpm exec openspec validate s3-12-web-csv-export --strict --no-interactive`; run `pnpm exec prettier --check --end-of-line auto` on the changed files; record the real output (all passed; see the change document)
- [x] 5.2 Write `docs/changes/s3-12-web-csv-export.md` from `docs/templates/change.md`, add its row to `docs/changes/README.md`, record the ADR as `Not applicable`, and note that the web may only be merged after the back end pull request
- [ ] 5.3 Ask the user for explicit confirmation before archiving the change

## 6. Link moved to the list header (project owner's choice)

- [x] 6.1 Red: tests for the link in the header, before the search field and the filters, with its look, white focus ring, contrast and narrow-screen wrapping (screen tests 4 failed, 34 passed; end-to-end 7 failed, 31 passed; the two narrow-screen cases passed as guards)
- [x] 6.2 Green: `action` slot in the section header, link restyled for navy, both pages updated, the row component removed (164 of 164 in the shared and screen files; 38 of 38 end-to-end)
- [x] 6.3 Verification: `pnpm verify`, the two Playwright files, prettier on the changed files and strict OpenSpec validation (2379 of 2379, 38 of 38, formatted, valid)

## 7. Scope change: CSV to Excel (author of the idea; pending the manager's confirmation)

- [x] 7.1 SDD: update the proposal (history of the format), the specs, this task list and the design (D6) to speak of Excel, keeping the change id; run `pnpm exec openspec validate s3-12-web-csv-export --strict --no-interactive`
- [x] 7.2 Red: the unit, screen and end-to-end tests and the link component test ask for the link named "Exportar Excel" and for no link named CSV; run them and record that they fail because the link still reads CSV (29 failed, 10 passed in the three Vitest files; 8 failed, 30 passed in the two Playwright files)
- [x] 7.3 Green: the text of the link becomes "Exportar Excel" (39 of 39 in the three Vitest files; 38 of 38 end-to-end)
- [x] 7.4 Refactor without changing behavior: `ExportCsvLink` becomes `ExportLink` (`export-link.tsx` and its test), no CSV left in the code except the change id and the test that asserts its absence (typecheck and lint exit 0; 32 files, 408 of 408 related tests)
- [x] 7.5 Consolidation: `pnpm verify`, the two Playwright files, prettier on the changed files and strict OpenSpec validation; update `docs/changes/s3-12-web-csv-export.md` and its row in `docs/changes/README.md`
- [ ] 7.6 The manager confirms the format (Excel) before the web pull request is merged
