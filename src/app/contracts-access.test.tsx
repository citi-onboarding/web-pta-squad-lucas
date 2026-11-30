import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { contracts } from "@/features/contracts/__tests__/fixtures";
import { env } from "@/shared/lib/env/env";
import { server } from "@/shared/testing/msw/server";

import {
  buildUser,
  expectSignedOut,
  handleIdentity,
  handleSession,
  renderAt,
  unauthorized,
} from "./testing/router-harness";

const contractsUrl = new URL("api/v1/contracts", env.VITE_API_URL).toString();
const pageTitle = "Contratos de fornecimento";
const serverReason =
  "O servidor não conseguiu responder corretamente. Tente novamente em instantes.";

function handleContracts(respond: () => Response) {
  const requests: Request[] = [];

  server.use(
    http.get(contractsUrl, ({ request }) => {
      requests.push(request.clone());

      return respond();
    }),
  );

  return requests;
}

describe("manager-only access to the contracts page", () => {
  it("shows the manager the menu item and the contracts list", async () => {
    handleIdentity(() => HttpResponse.json(buildUser("MANAGER")));
    handleContracts(() => HttpResponse.json(contracts));

    const router = renderAt("/contratos");

    expect(
      await screen.findByRole("heading", { name: pageTitle }),
    ).toBeInTheDocument();
    expect(await screen.findByRole("table")).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/contratos");
    expect(
      within(screen.getByRole("navigation")).getByRole("link", {
        name: "Contratos e avisos",
      }),
    ).toHaveAttribute("href", "/contratos");
  });

  it.each(["SELLER", "FINANCE", "ADMIN"])(
    "blocks %s on the route without requesting the list",
    async (role) => {
      handleIdentity(() => HttpResponse.json(buildUser(role)));
      const requests = handleContracts(() => HttpResponse.json(contracts));

      renderAt("/contratos");

      expect(
        await screen.findByText("Você não tem acesso a esta página"),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("heading", { name: pageTitle }),
      ).not.toBeInTheDocument();
      expect(screen.queryByRole("table")).not.toBeInTheDocument();
      expect(
        within(screen.getByRole("navigation")).queryByRole("link", {
          name: "Contratos e avisos",
        }),
      ).not.toBeInTheDocument();
      expect(requests).toHaveLength(0);
    },
  );

  it("shows no contract data when the API refuses the manager with 403", async () => {
    handleIdentity(() => HttpResponse.json(buildUser("MANAGER")));
    handleContracts(() =>
      HttpResponse.json(
        { title: "Forbidden", detail: "SERVER DETAIL", status: 403 },
        { status: 403 },
      ),
    );

    renderAt("/contratos");

    const alert = await screen.findByRole("alert");

    expect(alert).toHaveTextContent("Não foi possível carregar os contratos.");
    expect(alert).toHaveTextContent(serverReason);
    expect(alert).not.toHaveTextContent("SERVER DETAIL");
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(
      screen.queryByText(contracts[0]?.customer.name ?? ""),
    ).not.toBeInTheDocument();
  });

  it("takes the manager to sign-in when the session ends while the page is open", async () => {
    const { session } = handleSession("MANAGER");
    handleContracts(() => {
      session.active = false;

      return unauthorized();
    });

    const router = renderAt("/contratos");

    await expectSignedOut(router);
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });
});
