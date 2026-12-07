import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";

import { weeklyRevenue } from "@/features/dashboard/__tests__/fixtures";
import { server } from "@/shared/testing/msw/server";
import { apiUrl } from "@/shared/testing/test-api-client";

import {
  buildUser,
  expectSignedOut,
  handleIdentity,
  handleSession,
  renderAt,
  unauthorized,
  signInHeading,
} from "./testing/router-harness";

const RUNS_URL = apiUrl("api/v1/sync/runs");
const SYNCED_MESSAGE = "ERP sincronizado em 27/11/2026 14:05";

const run = {
  id: "run-1",
  kind: "AUTOMATIC",
  startedAt: "2026-11-27T17:05:00.000Z",
  finishedAt: "2026-11-27T17:06:00.000Z",
  result: "SUCCESS",
  recordsRead: 120,
  recordsChanged: 7,
  errorDetail: null,
};

function handleRuns(respond: () => Response) {
  const requests: Request[] = [];

  server.use(
    http.get(RUNS_URL, ({ request }) => {
      requests.push(request.clone());

      return respond();
    }),
  );

  return requests;
}

describe("ERP sync badge on signed-in pages", () => {
  it.each([
    { path: "/clientes", role: "SELLER", admin: false },
    { path: "/usuarios", role: "ADMIN", admin: true },
    { path: "/painel", role: "MANAGER", admin: false },
    { path: "/financeiro/fila", role: "FINANCE", admin: false },
  ])(
    "shows one header status and the appropriate link on $path for $role",
    async ({ path, role, admin }) => {
      handleSession(role);
      server.use(
        http.get(apiUrl("api/v1/users"), () => HttpResponse.json([])),
        http.get(apiUrl("api/v1/contracts"), () => HttpResponse.json([])),
        http.get(apiUrl("api/v1/dashboard/weekly-revenue"), () =>
          HttpResponse.json(weeklyRevenue),
        ),
      );
      const requests = handleRuns(() => HttpResponse.json([]));
      renderAt(path);

      const trigger = await screen.findByRole("button", {
        name: SYNCED_MESSAGE,
      });
      const header = trigger.closest<HTMLElement>(".shell-header");
      expect(header).not.toBeNull();
      expect(within(header!).getByRole("status")).toHaveTextContent(
        SYNCED_MESSAGE,
      );
      expect(
        screen
          .getAllByRole("status")
          .filter((status) => status.textContent === SYNCED_MESSAGE),
      ).toHaveLength(1);

      await userEvent.setup().click(trigger);
      const details = within(
        screen.getByRole("dialog", { name: "Conexão com o ERP" }),
      );
      const link = details.queryByRole("link", { name: /Ver execuções/ });
      if (admin) expect(link).toHaveAttribute("href", "/sincronizacao");
      else expect(link).not.toBeInTheDocument();
      expect(requests).toHaveLength(0);
    },
  );

  it("does not show the sync status on the sign-in screen", async () => {
    handleIdentity(unauthorized);
    renderAt("/entrar");

    expect(
      await screen.findByRole("heading", { name: signInHeading }),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/ERP sincronizado em|Sincronizado com o ERP em/),
    ).toBeNull();
  });
});

describe("ERP sync runs page", () => {
  beforeEach(() => {
    handleIdentity(unauthorized);
  });

  it("lists the runs for an administrator with the session, without asking for a token", async () => {
    handleSession("ADMIN");
    const requests = handleRuns(() => HttpResponse.json([run]));
    renderAt("/sincronizacao");

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Sincronização com o ERP",
      }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("table", {
        name: "Execuções da sincronização com o ERP",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("120 lidos · 7 alterados")).toBeInTheDocument();
    expect(screen.queryByLabelText("Token de administrador")).toBeNull();
    expect(requests[0]?.headers.get("Authorization")).toBeNull();
  });

  it("refuses another role without requesting the runs", async () => {
    handleIdentity(() => HttpResponse.json(buildUser("SELLER")));
    const requests = handleRuns(() => HttpResponse.json([run]));
    renderAt("/sincronizacao");

    expect(
      await screen.findByText("Você não tem acesso a esta página"),
    ).toBeInTheDocument();
    expect(requests).toHaveLength(0);
  });

  it("takes the administrator to sign-in when the session has ended", async () => {
    const { session } = handleSession("ADMIN");
    handleRuns(() => {
      session.active = false;

      return unauthorized();
    });
    const router = renderAt("/sincronizacao");

    await expectSignedOut(router);
  });
});
