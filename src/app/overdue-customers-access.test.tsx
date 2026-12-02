import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { overdueCustomersFixture } from "@/features/overdue-customers/__tests__/fixtures";
import { env } from "@/shared/lib/env/env";
import { server } from "@/shared/testing/msw/server";

import { buildUser, handleIdentity, renderAt } from "./testing/router-harness";

const overdueUrl = new URL(
  "api/v1/overdue-customers",
  `${env.VITE_API_URL}/`,
).toString();

describe("role-based access to /painel overdue customers", () => {
  it.each(["MANAGER", "FINANCE"] as const)(
    "renders the overdue customers table on /painel for %s",
    async (role) => {
      handleIdentity(() => HttpResponse.json(buildUser(role)));
      server.use(
        http.get(overdueUrl, () => HttpResponse.json(overdueCustomersFixture)),
      );

      renderAt("/painel");

      expect(
        await screen.findByRole("heading", { name: "Painel do comercial" }),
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
});
