import { QueryClient } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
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

function renderPage(queryClient?: QueryClient) {
  const router = createMemoryRouter(routes, {
    initialEntries: ["/sincronizacao"],
  });
  const view = render(
    <TestProviders queryClient={queryClient}>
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
    vi.useRealTimers();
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

  it("does not show rows fetched with a previous token once it is rejected and a new token is tried", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let rejectAll = false;
    server.use(
      http.get(RUNS_URL, () =>
        rejectAll
          ? new HttpResponse(null, { status: 401 })
          : // A run in progress makes the list refresh every 10 seconds.
            HttpResponse.json([{ ...RUN, result: null, finishedAt: null }]),
      ),
    );
    renderPage();

    await submitToken();
    expect(await screen.findByRole("table")).toBeInTheDocument();
    expect(screen.getByText("120 lidos · 7 alterados")).toBeInTheDocument();

    rejectAll = true;
    await vi.advanceTimersByTimeAsync(10_000);
    await screen.findByText(/Token recusado/);
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(
      screen.queryByText("120 lidos · 7 alterados"),
    ).not.toBeInTheDocument();

    await submitToken("second-token-456");
    expect(
      screen.queryByText("120 lidos · 7 alterados"),
    ).not.toBeInTheDocument();
    await screen.findByText(/Token recusado/);
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(
      screen.queryByText("120 lidos · 7 alterados"),
    ).not.toBeInTheDocument();
  });

  it("stops refreshing once the run in progress has finished", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let calls = 0;
    server.use(
      http.get(RUNS_URL, () => {
        calls += 1;
        return HttpResponse.json([
          calls === 1 ? { ...RUN, result: null, finishedAt: null } : RUN,
        ]);
      }),
    );
    renderPage();

    await submitToken();
    expect(await screen.findByText("Em andamento")).toBeInTheDocument();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(await screen.findByText("OK")).toBeInTheDocument();
    expect(calls).toBe(2);

    await vi.advanceTimersByTimeAsync(60_000);

    expect(calls).toBe(2);
  });

  it("still renders the page and loads the runs when the status endpoint fails", async () => {
    server.use(
      http.get(STATUS_URL, () => new HttpResponse(null, { status: 500 })),
    );
    renderPage();

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Sincronização com o ERP",
      }),
    ).toBeInTheDocument();
    expect(
      await screen.findByText("Status da sincronização indisponível"),
    ).toBeInTheDocument();

    await submitToken();

    expect(await screen.findByRole("table")).toBeInTheDocument();
  });

  it("forgets the runs from the cache once the screen is left", async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const { router } = renderPage(queryClient);

    await submitToken();
    await screen.findByRole("table");
    expect(queryClient.getQueryData(["erp-sync", "runs"])).toBeDefined();

    await router.navigate("/");

    await waitFor(() =>
      expect(queryClient.getQueryData(["erp-sync", "runs"])).toBeUndefined(),
    );
  });

  it("moves focus to the token field after the token is rejected", async () => {
    renderPage();

    await submitToken("wrong-token-999");

    await screen.findByText(/Token recusado/);
    expect(screen.getByLabelText("Token de administrador")).toHaveFocus();
  });

  it("moves focus to the loading status and then to the table after a token is submitted", async () => {
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    server.use(
      http.get(RUNS_URL, async () => {
        await gate;
        return HttpResponse.json([RUN]);
      }),
    );
    renderPage();

    await submitToken();

    expect(await screen.findByText("Carregando execuções…")).toHaveFocus();

    release();

    expect(await screen.findByRole("table")).toHaveFocus();
  });
});
