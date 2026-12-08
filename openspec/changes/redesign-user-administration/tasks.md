## 1. SDD

- [x] 1.1 Write proposal, delta spec, design and tasks
- [x] 1.2 Run `pnpm exec openspec validate redesign-user-administration --strict`

## 2. Red

- [x] 2.1 The developer writes the list cases in `src/app/user-administration.test.tsx`: subtitle, section and count, columns, name with email, role names with icons hidden from assistive technology, "—", last access texts, "(você)" only on the signed-in administrator's row, empty list text, note below the section
- [x] 2.2 The developer writes the search, filter and ordering cases: initial "Acesso mais recente primeiro" with never-signed-in users last, oldest first, stable ties, no "Ordem padrão" option, search ignoring case and accents on name and email, profile filter, "N de M usuários", "Nenhum usuário encontrado." announced, hidden rows out of the accessibility tree and the tab order, no request made
- [x] 2.3 The developer writes the registration cases: field labels, ERP seller field only for sellers with its help text, each validation message with `aria-invalid` and focus on the first invalid field, message cleared on change, nothing sent while invalid, "Cadastrar usuário" unavailable without ERP seller names, conflicts beside the fields
- [x] 2.4 The developer writes the link and renewal cases: titles and announcements for registration and renewal, read-only field "Link de convite", validity text, "Copiar link de acesso" → "Link copiado" → back (fake timers), clipboard refusal, "Concluir"; "Gerando…" while renewing
- [x] 2.5 The developer writes the focus return cases in `src/shared/components/__tests__/modal-dialog.test.tsx` and in the page: "Cancelar" and Escape return the focus to the opener
- [x] 2.6 Update the existing tests broken by the redesign (`ciclo0-falhas.md`, usuários): `user-administration-review.test.tsx` (6: button name), `user-administration.test.tsx` (13: columns, button name, link dialog texts, renewal row reading the action instead of the state); keep the pending-submission and unauthorized cases unchanged in intent
- [ ] 2.7 The developer updates Playwright + axe tests in `e2e/user-administration.spec.ts`: search, filter and ordering by keyboard, registration with validation, link delivery and renewal, focus return, the table region at 390 px, dialogs at 390 px, light and dark axe scans; "Gerar novo link" and "Link copiado" covered only by e2e and captures — partial: light and dark axe scans and the narrow width run; search, filter and ordering by keyboard, validation and focus return end to end stay pending and are declared in the pull request
- [x] 2.8 Run the new tests in the base worktree `.develop-web` (detached at `590e7bb`, without the redesign code) and record the failures: Red proven against base worktree .develop-web

## 3. Green

- [x] 3.1 Change the initial order to last access, most recent first, and remove "Ordem padrão" (design D1)
- [x] 3.2 List, search, filter, ordering and "(você)" with `currentUserId` from `users-route.tsx`
- [x] 3.3 Registration dialog with own validation; link and renewal dialogs
- [x] 3.4 `ModalDialog` icon, footer and focus return
- [x] 3.5 Run the narrow tests, then `pnpm test` and `pnpm typecheck`

## 4. Refactor

- [ ] 4.1 Review and refactor with tests green (ordering and matching as pure functions under `lib/`) — not run as a separate phase for this change; declared in the pull request

## 5. Consolidation

- [x] 5.1 Run `pnpm format:check`, `pnpm verify` (typecheck, lint, tests, `openspec validate --strict`), `pnpm test:coverage`, `pnpm build`, `pnpm test:e2e`
- [x] 5.2 Write `docs/changes/redesign-user-administration.md` with `citi-close-change` (ADR evaluation: not applicable, design D6)
- [ ] 5.3 Archive only after `s1-04-web-user-administration` (design D4) and with explicit confirmation
