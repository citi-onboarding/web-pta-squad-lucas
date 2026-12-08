import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { makeHistory } from "@/features/agent-run-log/__tests__/fixtures";
import { server } from "@/shared/testing/msw/server";
import { apiUrl } from "@/shared/testing/test-api-client";

import { destinationFor } from "./role-access";
import {
  expectSignedOut,
  handleIdentity,
  handleSession,
  renderAt,
  unauthorized,
} from "./testing/router-harness";

const PATH = "/execucoes-do-agente";
const noAccess = "Você não tem acesso a esta página";

function handleRuns(
  respond: () => Response = () => HttpResponse.json(makeHistory()),
) {
  const requests: Request[] = [];

  server.use(
    http.get(apiUrl("api/v1/triage/runs"), ({ request }) => {
      requests.push(request.clone());

      return respond();
    }),
  );

  return requests;
}

const menuLinks = async () =>
  within(await screen.findByRole("navigation"))
    .getAllByRole("link")
    .map((link) => link.textContent);

describe("Administrator access to the agent run history", () => {
  beforeEach(() => {
    handleIdentity(unauthorized);
    server.use(
      http.get(apiUrl("api/v1/users"), () => HttpResponse.json([])),
      http.get(apiUrl("api/v1/contracts"), () => HttpResponse.json([])),
    );
  });

  it("Administrator opens the screen from the menu", async () => {
    handleSession("ADMIN");
    const requests = handleRuns();
    const router = renderAt("/usuarios");

    await userEvent
      .setup()
      .click(await screen.findByRole("link", { name: "Execuções do agente" }));

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Execuções do agente",
      }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(PATH);
    expect(
      screen.getByText(
        "Veja o que o agente de triagem fez em cada documento e quanto custou.",
      ),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("table", {
        name: "Execuções do agente de triagem",
      }),
    ).toBeInTheDocument();
    expect(requests).toHaveLength(1);
    expect(requests[0]?.headers.get("Authorization")).toBeNull();
  });

  it("Administrator menu order", async () => {
    handleSession("ADMIN");
    renderAt("/usuarios");

    expect(await menuLinks()).toEqual([
      "Usuários",
      "Carga do histórico",
      "Sincronização com o ERP",
      "Execuções do agente",
    ]);
    expect(
      within(screen.getByRole("navigation")).getByRole("button", {
        name: "Sair",
      }),
    ).toBeInTheDocument();
    expect(destinationFor("ADMIN")).toBe("/usuarios");
  });

  it.each(["SELLER", "MANAGER", "FINANCE"])(
    "Other roles neither see nor open the screen: %s",
    async (role) => {
      handleSession(role);
      const requests = handleRuns();
      renderAt(PATH);

      expect(await screen.findByText(noAccess)).toBeInTheDocument();
      expect(await menuLinks()).not.toContain("Execuções do agente");
      expect(requests).toHaveLength(0);
    },
  );

  it("No session", async () => {
    handleIdentity(unauthorized);
    const requests = handleRuns();
    const router = renderAt(PATH);

    await expectSignedOut(router);
    expect(requests).toHaveLength(0);
  });

  it("Session ended", async () => {
    const { session } = handleSession("ADMIN");
    const requests = handleRuns(() => {
      session.active = false;

      return unauthorized();
    });
    const router = renderAt(PATH);

    await expectSignedOut(router);
    expect(requests).toHaveLength(1);
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("Access refused by the server: shows no access and checks the session again", async () => {
    const { identityRequests } = handleSession("ADMIN");
    handleRuns(() => HttpResponse.json({ status: 403 }, { status: 403 }));
    renderAt(PATH);

    expect(await screen.findByText(noAccess)).toBeInTheDocument();
    expect(screen.queryByRole("table")).toBeNull();
    // Once by the page guard and once more because of the refusal.
    await vi.waitFor(() => expect(identityRequests).toHaveLength(2));
  });
});
