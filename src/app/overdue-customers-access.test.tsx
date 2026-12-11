import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { riskList } from "@/features/churn-risk/__tests__/fixtures";
import { weeklyRevenue } from "@/features/dashboard/__tests__/fixtures";
import { overdueCustomersFixture } from "@/features/overdue-customers/__tests__/fixtures";
import { env } from "@/shared/lib/env/env";
import { server } from "@/shared/testing/msw/server";

import { buildUser, handleIdentity, renderAt } from "./testing/router-harness";

const revenueUrl = new URL(
  "api/v1/dashboard/weekly-revenue",
  env.VITE_API_URL,
).toString();
const syncStatusUrl = new URL(
  "api/v1/sync/status",
  `${env.VITE_API_URL}/`,
).toString();
const overdueUrl = new URL(
  "api/v1/overdue-customers",
  `${env.VITE_API_URL}/`,
).toString();

const contractsUrl = new URL("api/v1/contracts", env.VITE_API_URL).toString();
const churnRiskUrl = new URL("api/v1/churn-risk", env.VITE_API_URL).toString();

describe("role-based access to /painel overdue customers", () => {
  it.each(["MANAGER", "FINANCE"] as const)(
    "renders the overdue customers table on /painel for %s",
    async (role) => {
      handleIdentity(() => HttpResponse.json(buildUser(role)));
      server.use(
        http.get(contractsUrl, () => HttpResponse.json([])),
        http.get(churnRiskUrl, () => HttpResponse.json(riskList)),
        http.get(overdueUrl, () => HttpResponse.json(overdueCustomersFixture)),
        http.get(revenueUrl, () => HttpResponse.json(weeklyRevenue)),
      );

      renderAt("/painel");

      expect(
        await screen.findByRole("heading", { name: "Painel do comercial" }),
      ).toBeInTheDocument();
      expect(screen.getByText("Olá, Test")).toBeInTheDocument();
      expect(
        screen.getByText(
          "Faturamento da semana, comparação com a anterior e vendedores.",
        ),
      ).toBeInTheDocument();
      expect(screen.getByRole("tab", { name: "Semana" })).toHaveAttribute(
        "aria-selected",
        "true",
      );
      expect(
        screen.getByRole("tab", { name: "Evolução mensal" }),
      ).toBeEnabled();
      await userEvent
        .setup()
        .click(await screen.findByRole("tab", { name: "Clientes em atraso" }));
      expect(
        screen.getByText(
          "Acompanhe os clientes com títulos vencidos e priorize a cobrança.",
        ),
      ).toBeInTheDocument();
      const table = await screen.findByRole("table", {
        name: /Clientes em atraso/i,
      });
      expect(
        within(table).getByText("Comercial Sobral S.A."),
      ).toBeInTheDocument();
    },
  );

  it.each(["SELLER", "ADMIN"] as const)(
    "blocks %s on /painel without requesting overdue customers",
    async (role) => {
      const requests: Request[] = [];
      handleIdentity(() => HttpResponse.json(buildUser(role)));
      server.use(
        http.get(contractsUrl, () => HttpResponse.json([])),
        http.get(overdueUrl, ({ request }) => {
          requests.push(request.clone());
          return HttpResponse.json(overdueCustomersFixture);
        }),
      );

      renderAt("/painel");

      expect(
        await screen.findByText("Você não tem acesso a esta página"),
      ).toBeInTheDocument();
      expect(requests).toHaveLength(0);
    },
  );

  it.each([
    {
      state: "synchronized",
      erpAvailable: true,
      text: /^ERP sincronizado em /,
    },
    {
      state: "unavailable",
      erpAvailable: false,
      text: /^ERP fora do ar · dados de /,
    },
  ])(
    "shows the ERP status in the header when the ERP is $state, without the frame strip",
    async ({ erpAvailable, text }) => {
      handleIdentity(() => HttpResponse.json(buildUser("MANAGER")));
      server.use(
        http.get(contractsUrl, () => HttpResponse.json([])),
        http.get(overdueUrl, () => HttpResponse.json(overdueCustomersFixture)),
        http.get(revenueUrl, () => HttpResponse.json(weeklyRevenue)),
        http.get(syncStatusUrl, () =>
          HttpResponse.json({
            lastSuccessfulSyncAt: "2026-11-27T17:05:00.000Z",
            running: false,
            erpAvailable,
          }),
        ),
      );

      renderAt("/painel");

      const status = await screen.findByRole("button", { name: text });
      const header = status.closest<HTMLElement>(".shell-header");
      expect(header).not.toBeNull();
      expect(within(header!).getByRole("status")).toHaveTextContent(text);
      expect(
        screen.queryByText(/^Sincronizado com o ERP em /),
      ).not.toBeInTheDocument();
      expect(
        screen
          .getAllByRole("status")
          .filter((status) => /ERP/.test(status.textContent ?? "")),
      ).toHaveLength(1);
    },
  );
});
