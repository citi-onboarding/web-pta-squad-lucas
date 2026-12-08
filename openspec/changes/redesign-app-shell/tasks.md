## 1. SDD

- [x] 1.1 Write proposal, delta spec, design and tasks
- [x] 1.2 Run `pnpm exec openspec validate redesign-app-shell --strict`

## 2. Red

- [x] 2.1 The developer writes Vitest tests in `src/app/internal-frame.test.tsx`: the header shows only the ERP status on every page, `/painel` included, with no breadcrumb or second strip; menu order entries → appearance switch → name and role → "Sair"; refused page keeps the status
- [x] 2.2 The developer writes `src/app/theme.test.tsx`: "Modo escuro" switch is unchecked by default under a dark preference, turns the frame dark and checked, survives a remount, works when `localStorage` throws, and leaves `/entrar`, `/criar-senha` and the session failure screen light; collapsed tooltip "Aparência: modo claro"
- [x] 2.3 The developer writes `src/app/page-transition.test.tsx` with `document.startViewTransition` stubbed (browser API): a menu entry starts one transition and the next page appears; a `?q=` change, `replace`, a history step and moves to or from `/`, `/entrar`, `/criar-senha` start none; the picture is released after 1.5 s (fake timers); without support the page opens at once; typed characters in the customer search are all kept
- [x] 2.4 The developer writes `src/app/energized-entrance.test.tsx`: the first frame after sign-in has the energized state and loses it after 1000 ms; a reload, a restored session, another page, reduced motion and a sign-in older than 10 s do not energize
- [x] 2.5 The developer writes the session failure cases in `src/app/session.test.tsx`: `429`, `500`, network error, invalid body and root show "Não foi possível conectar" and the fixed text without any reason; a pending retry keeps the screen, disables the button, sets `aria-busy` and announces "Verificando…"; a second failure keeps the same screen with the button available; the session is not ended
- [x] 2.6 The developer writes `src/shared/components/__tests__/tab-bar.test.tsx`: one tab in the tab order, ArrowLeft/ArrowRight wrap, Home/End, an unavailable tab is not selectable, each tab controls its panel
- [x] 2.6a The developer writes `src/shared/components/__tests__/metric-group.test.tsx` (indicators carry no hover class and are not focusable) and, in `e2e/internal-frame.spec.ts`, compares the computed hover background of a customer result row and a dashboard shortcut cell in light and dark (same value per appearance, contrast passes) and checks that a plain indicator does not change
- [x] 2.7 Update the existing tests broken by the redesign (`ciclo0-falhas.md`, auth/moldura): `destination-reveal.test.tsx` (6), `internal-frame.test.tsx` (7), `offline.test.tsx` (2: fixed text on the identity check, single alert on sign-out), `role-access.test.tsx` (7: menu with the switch, new page headings), `session.test.tsx` (7), `sign-in.test.tsx` (2), `sign-out.test.tsx` (3: one alert)
- [x] 2.8 The developer writes Playwright + axe tests in `e2e/internal-frame.spec.ts`: workspace margins and inner scroll, 232/64 px, tooltips, current entry, collapsed sign-out failure, 390 px; light and dark axe scans of every role page at 1280 and 390 px, "Meus pedidos" and an order detail included; the dark choice survives a reload with no light first paint; a menu move keeps the old page until the new one; the session failure screen and its retry; the energized entrance with a capture (states never seen in the preview are covered only by e2e and capture)
- [x] 2.9 Run the new tests in the base worktree `.develop-web` (detached at `590e7bb`, without the redesign code) and record the failures: Red proven against base worktree .develop-web
- [x] 2.10 Run them in this worktree and record which already pass with the preview code

## 3. Green

- [x] 3.1 Frame: workspace surface, collapsible menu, tooltips, current entry, header `status` slot on every route (`role-page`, `customer-detail-route`, `my-order-route`, `order-builder-route`)
- [x] 3.2 Dark appearance: tokens in `globals.css`, the theme script in `index.html`, `useTheme`, the lamp switch, and the minimum token replacements in the "Meus pedidos" components (`order-status-chip`, `order-items-table` and any colour the dark scan flags)
- [x] 3.2a Hover token `--color-surface-hover` in `globals.css` for both appearances and `MetricGroup` without hover (design D5a)
- [x] 3.3 Page transition wrapper in `router.tsx` and `page-transition.ts`
- [x] 3.4 Energized entrance in the transition controller and `AppShell`
- [x] 3.5 `StatePage`, `IdentityFailure` with the fixed text and `useRetainedFailure` in the root and the guard
- [x] 3.6 `TabBar` in `src/shared/components`
- [x] 3.7 Run the narrow tests, then `pnpm test` and `pnpm typecheck`

## 4. Refactor

- [x] 4.1 Review and refactor with tests green (no copied rules, no feature-to-feature import, shared code free of app imports)

## 5. Consolidation

- [x] 5.1 Run `pnpm format:check`, `pnpm verify` (typecheck, lint, tests, `openspec validate --strict`), `pnpm test:coverage`, `pnpm build`, `pnpm test:e2e`
- [x] 5.2 Write `docs/changes/redesign-app-shell.md` and the ADRs of design D10 with `citi-close-change`
- [ ] 5.3 Check the merged `auth` spec in a scratch copy of `openspec/` (design D9); archive only after the earlier `auth` changes and with explicit confirmation
