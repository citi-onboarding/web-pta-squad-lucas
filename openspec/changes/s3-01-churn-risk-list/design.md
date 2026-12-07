## Context

See `proposal.md` for motivation and `specs/churn-risk/spec.md` for observable requirements.

On `develop`:

- `src/app/role-access.ts` already lists `{ path: "/clientes-em-risco", title: "Clientes em risco" }` for `SELLER` and `MANAGER`, and `{ path: "/painel", title: "Painel do comercial" }` for `MANAGER` and `FINANCE`.
- `src/app/routes/dashboard-page.tsx` composes dashboard tabs in `src/app` so features remain isolated (`AGENTS.md`).
- `src/features/customers/components/risk-block.tsx` already renders a reserved `"Risco de perda"` section on `/clientes/:id`, and `src/features/customers/types/customer.ts` has `risk: z.unknown()`.

## Goals / Non-Goals

**Goals:**

- Match the DistriLux prototype visual design (`#FEF4F2` high-risk card, `#FFF8EC` medium-risk card, `#F2F5FF` contacted card, pill risk badges, `"Vendedor já ligou"` button, `"✓ Contato registrado"` + date + user + `"Desfazer"`) with zero WCAG 2.1 AA axe violations at desktop and `390 px` viewports.
- Preserve strict feature isolation (`src/app` composes `churn-risk`, `dashboard`, `overdue-customers`, and `erp-sync`; `customers` validates its own `risk` field independently).

**Non-Goals:**

- Cross-feature imports between `src/features/churn-risk` and `src/features/customers` or `src/features/dashboard`.

## Decisions

### 1. Standalone page at `/clientes-em-risco`

- **Decision:** Render `ChurnRiskPage` from `src/app/routes/churn-risk-route.tsx` through the sidebar. `MANAGER` and `FINANCE` see the link below `"Painel do comercial"`. `SELLER` keeps the current entry below `"Clientes"`. The dashboard continues to show `"Semana"`, `"Clientes em atraso"`, and `"Evolução mensal"`.
- **Trade-off:** A single route puts the same filters and contact behavior behind one menu entry for each authorized role.

### 2. List query and confirmed contact updates

- **Decision:** Key list queries under `["churn-risk", "list"]` with viewer identity and active server filters. Recording (`POST /api/v1/churn-risk/:customerCode/contacted`) and undoing (`DELETE /api/v1/churn-risk/:customerCode/contacted`) update the affected cached row on success and invalidate churn-risk lists so the row status and the blue `"Já contatados"` card stay synchronized with the server. The card derives its count from the same filtered rows.

### 3. Customer Card `RiskBlock` (`US-004`)

- **Decision:** Replace `risk: z.unknown()` in `src/features/customers/types/customer.ts` with a nullable Zod object `{ band: z.enum(["HIGH", "MEDIUM", "LOW"]), mainReason: z.string(), calculatedAt: z.string() }.nullable()`. Update `RiskBlock` to show `"Ainda não disponível."` when `risk === null` (keeping all existing `S2-02` fixtures compatible) and render the band badge (`Alto`, `Médio`, `Baixo`), `mainReason`, and `Calculado em dd/MM/yyyy` (parsed via `parseAbsolute` from `@/shared/lib/datetime`) when present.

### 4. ADR Evaluation

- **Decision:** No new ADR is needed; all composition, transport injection, date parsing (`parseAbsolute` / `parseWallClock`), and Zod boundary patterns follow existing ADRs.

## Risks / Trade-offs

- **[Risk] WCAG AA contrast on soft red/amber/blue summary cards and badges** → **Mitigation:** Use high-contrast foreground hues (`#B42318` / `#7A271A`, `#93520A`, `#22336A`, `#067647`, `#4A5672` with explicit `dark:` classes) and verify with `@axe-core/playwright` at desktop and `390 px`.

## Risk detail extension

Use a nested path under `/clientes-em-risco` so the sidebar and back link identify the originating screen. Keep the standard customer search route and card. Compose the existing customer card data and the risk detail query at the app boundary. Build the prototype layout from responsive identity, risk, overdue and order panels with a dark credit panel. The new-order action keeps the customer's ID and existing eligibility. The triage action navigates to its existing page where authorized. Use the existing ERP status display. The customer link remains keyboard accessible, with contact controls operating independently.
