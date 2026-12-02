import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";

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
const SYNCED_MESSAGE = "Sincronizado com o ERP em 27/11/2026 14:05";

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
  it("shows the sync status above a seller page", async () => {
    handleSession("SELLER");
    renderAt("/clientes");

    expect(await screen.findByText(SYNCED_MESSAGE)).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Clientes" }),
    ).toBeInTheDocument();
  });

  it("shows the sync status above an administrator page", async () => {
    handleSession("ADMIN");
    renderAt("/carga");

    expect(await screen.findByText(SYNCED_MESSAGE)).toBeInTheDocument();
  });

  it("does not show the sync status on the sign-in screen", async () => {
    handleIdentity(unauthorized);
    renderAt("/entrar");

    expect(
      await screen.findByRole("heading", { name: signInHeading }),
    ).toBeInTheDocument();
    expect(screen.queryByText(SYNCED_MESSAGE)).toBeNull();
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
