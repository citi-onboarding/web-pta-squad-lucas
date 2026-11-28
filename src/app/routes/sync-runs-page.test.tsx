import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { server } from "@/shared/testing/msw/server";
import { apiUrl } from "@/shared/testing/test-api-client";
import { TestProviders } from "@/shared/testing/test-providers";

import { routes } from "../router";

const TOKEN = "super-secret-token-123";
const RUNS_URL = apiUrl("api/v1/sync/runs");
const STATUS_URL = apiUrl("api/v1/sync/status");

const RUN = {
  id: "run-1",
  kind: "AUTOMATIC",
  startedAt: "2026-11-27T17:05:00.000Z",
  finishedAt: "2026-11-27T17:06:00.000Z",
  result: "SUCCESS",
  recordsRead: 120,
  recordsChanged: 7,
  errorDetail: null,
};

let runsAuthorization: string | null;
let runsRequests: number;
let statusAuthorization: string | null;

function renderPage() {
  const router = createMemoryRouter(routes, {
    initialEntries: ["/admin/erp-sync"],
  });
  const view = render(
    <TestProviders>
      <RouterProvider router={router} />
    </TestProviders>,
  );

  return { router, ...view };
}

async function submitToken(token = TOKEN) {
  await userEvent.type(screen.getByLabelText("Token de administrador"), token);
  await userEvent.click(
    screen.getByRole("button", { name: "Carregar execuções" }),
  );
}

describe("administrator sync page", () => {
  beforeEach(() => {
    runsAuthorization = null;
    runsRequests = 0;
    statusAuthorization = "unset";
    server.use(
      http.get(STATUS_URL, ({ request }) => {
        statusAuthorization = request.headers.get("authorization");
        return HttpResponse.json({
          lastSuccessfulSyncAt: "2026-11-27T17:05:00.000Z",
          running: false,
          erpAvailable: true,
        });
      }),
      http.get(RUNS_URL, ({ request }) => {
        runsRequests += 1;
        runsAuthorization = request.headers.get("authorization");
        return runsAuthorization === `Bearer ${TOKEN}`
          ? HttpResponse.json([RUN])
          : new HttpResponse(null, { status: 401 });
      }),
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("asks for the token first and makes no runs request", async () => {
    renderPage();

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Sincronização com o ERP",
      }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Token de administrador")).toBeInTheDocument();
    expect(runsRequests).toBe(0);
  });

  it("lists the runs with the bearer token and never sends it to the status endpoint", async () => {
    renderPage();

    await submitToken();

    expect(await screen.findByRole("table")).toBeInTheDocument();
    expect(runsAuthorization).toBe(`Bearer ${TOKEN}`);
    await screen.findByText(/Sincronizado com o ERP em/);
    expect(statusAuthorization).toBeNull();
    expect(screen.queryByDisplayValue(TOKEN)).not.toBeInTheDocument();
  });

  it("does not persist the token in any browser store or in the URL", async () => {
    const { router } = renderPage();

    await submitToken();
    await screen.findByRole("table");

    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
    expect(document.cookie).toBe("");
    expect(JSON.stringify(router.state.location)).not.toContain(TOKEN);
  });

  it("asks for the token again after a reload", async () => {
    const first = renderPage();

    await submitToken();
    await screen.findByRole("table");
    first.unmount();
    renderPage();

    expect(
      await screen.findByLabelText("Token de administrador"),
    ).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("discards a rejected token without logging it", async () => {
    const consoleSpies = (
      ["log", "info", "warn", "error", "debug"] as const
    ).map((method) => vi.spyOn(console, method).mockImplementation(() => {}));
    renderPage();

    await submitToken("wrong-token-999");

    expect(
      await screen.findByText(
        "Token recusado. Informe o token de administrador novamente.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Token de administrador")).toHaveValue("");
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    for (const spy of consoleSpies) {
      expect(JSON.stringify(spy.mock.calls)).not.toContain("wrong-token-999");
    }
  });

  it("does not show rows fetched with a previous token to a new token", async () => {
    renderPage();
    await submitToken("wrong-token-999");
    await screen.findByText(/Token recusado/);

    await submitToken();

    expect(await screen.findByRole("table")).toBeInTheDocument();
    expect(runsAuthorization).toBe(`Bearer ${TOKEN}`);
  });
});
