import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";

import { makeReport } from "@/features/historical-load/__tests__/fixtures";
import { server } from "@/shared/testing/msw/server";
import { apiUrl } from "@/shared/testing/test-api-client";

import {
  expectSignedOut,
  handleIdentity,
  handleSession,
  renderAt,
  unauthorized,
} from "./testing/router-harness";

const PATH = "/carga";
const noAccess = "Você não tem acesso a esta página";

// Every request to the historical load, whatever its path.
function handleHistoricalLoad() {
  const requests: Request[] = [];

  server.use(
    http.get(apiUrl("api/v1/historical-load/*"), ({ request }) => {
      requests.push(request.clone());

      return HttpResponse.json(makeReport());
    }),
  );

  return requests;
}

const menuLinks = async () =>
  within(await screen.findByRole("navigation"))
    .getAllByRole("link")
    .map((link) => link.textContent);

describe("Administrator access to the load report", () => {
  beforeEach(() => {
    handleIdentity(unauthorized);
    server.use(
      http.get(apiUrl("api/v1/users"), () => HttpResponse.json([])),
      http.get(apiUrl("api/v1/contracts"), () => HttpResponse.json([])),
    );
  });

  it("Administrator opens the report from the menu", async () => {
    handleSession("ADMIN");
    const requests = handleHistoricalLoad();
    const router = renderAt("/usuarios");

    await userEvent
      .setup()
      .click(await screen.findByRole("link", { name: "Carga do histórico" }));

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Carga do histórico",
      }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(PATH);
    expect(
      await screen.findByRole("region", { name: "Visão geral da carga" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Em construção")).toBeNull();
    expect(requests).toHaveLength(1);
    expect(new URL(requests[0]!.url).pathname).toMatch(
      /\/api\/v1\/historical-load\/report$/,
    );
    expect(requests[0]?.headers.get("Authorization")).toBeNull();
  });

  it("keeps the menu entry in its position", async () => {
    handleSession("ADMIN");
    handleHistoricalLoad();
    renderAt(PATH);

    expect(await menuLinks()).toEqual([
      "Usuários",
      "Carga do histórico",
      "Sincronização com o ERP",
      "Execuções do agente",
    ]);
  });

  it("Manager opens the address", async () => {
    handleSession("MANAGER");
    const requests = handleHistoricalLoad();
    renderAt(PATH);

    expect(await screen.findByText(noAccess)).toBeInTheDocument();
    expect(await menuLinks()).not.toContain("Carga do histórico");
    expect(requests).toHaveLength(0);
  });

  it.each(["SELLER", "FINANCE"])("Other roles: %s", async (role) => {
    handleSession(role);
    const requests = handleHistoricalLoad();
    renderAt(PATH);

    expect(await screen.findByText(noAccess)).toBeInTheDocument();
    expect(await menuLinks()).not.toContain("Carga do histórico");
    expect(requests).toHaveLength(0);
  });

  it("No session", async () => {
    handleIdentity(unauthorized);
    const requests = handleHistoricalLoad();
    const router = renderAt(PATH);

    await expectSignedOut(router);
    expect(requests).toHaveLength(0);
  });
});
