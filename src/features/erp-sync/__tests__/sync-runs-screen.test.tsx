import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import type { JsonBodyType } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";

import { server } from "@/shared/testing/msw/server";
import { apiUrl, createTestApiClient } from "@/shared/testing/test-api-client";
import { TestProviders } from "@/shared/testing/test-providers";

import { SyncRunsScreen } from "../components/sync-runs-screen";

const RUNS_URL = apiUrl("api/v1/sync/runs");

function makeRun(overrides: Record<string, unknown> = {}) {
  return {
    id: "run-1",
    kind: "AUTOMATIC",
    startedAt: "2026-11-27T17:05:00.000Z", // 14:05 in America/Maceio
    finishedAt: "2026-11-27T17:06:00.000Z",
    result: "SUCCESS",
    recordsRead: 120,
    recordsChanged: 7,
    errorDetail: null,
    ...overrides,
  };
}

function stubRuns(body: JsonBodyType, status = 200) {
  server.use(http.get(RUNS_URL, () => HttpResponse.json(body, { status })));
}

function renderScreen(
  props: Partial<Parameters<typeof SyncRunsScreen>[0]> = {},
) {
  const onUnauthorized = vi.fn();

  render(
    <TestProviders>
      <SyncRunsScreen
        apiClient={createTestApiClient()}
        onUnauthorized={onUnauthorized}
        {...props}
      />
    </TestProviders>,
  );

  return { onUnauthorized };
}

describe("SyncRunsScreen with the session", () => {
  it("requests the runs as soon as it opens, without a token field or Authorization header", async () => {
    const requests: Request[] = [];
    server.use(
      http.get(RUNS_URL, ({ request }) => {
        requests.push(request.clone());
        return HttpResponse.json([makeRun()]);
      }),
    );
    renderScreen();

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Sincronização com o ERP",
      }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("table", {
        name: "Execuções da sincronização com o ERP",
      }),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText("Token de administrador")).toBeNull();
    expect(requests).toHaveLength(1);
    expect(requests[0]?.headers.get("Authorization")).toBeNull();
  });
});

describe("SyncRunsScreen list", () => {
  it("shows the columns and one row per run in the order received", async () => {
    stubRuns([
      makeRun({ id: "a", startedAt: "2026-11-27T17:05:00.000Z" }),
      makeRun({ id: "b", startedAt: "2026-11-27T16:05:00.000Z" }),
    ]);
    renderScreen();

    await screen.findByRole("table");

    expect(
      screen.getAllByRole("columnheader").map((header) => header.textContent),
    ).toEqual(["Início", "Tipo", "Resultado", "Detalhe"]);
    const rows = screen.getAllByRole("row").slice(1);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent("27/11/2026 14:05");
    expect(rows[1]).toHaveTextContent("27/11/2026 13:05");
  });

  it("describes an automatic successful run", async () => {
    stubRuns([makeRun()]);
    renderScreen();

    const row = await screen.findByRole("row", { name: /27\/11\/2026 14:05/ });

    expect(within(row).getByText("Automática")).toBeInTheDocument();
    expect(within(row).getByText("OK")).toBeInTheDocument();
    expect(
      within(row).getByText("120 lidos · 7 alterados"),
    ).toBeInTheDocument();
  });

  it("describes a manual failed run with its error detail", async () => {
    stubRuns([
      makeRun({
        kind: "MANUAL",
        result: "FAILED",
        recordsRead: 0,
        recordsChanged: 0,
        errorDetail: "ERP timeout",
      }),
    ]);
    renderScreen();

    const row = await screen.findByRole("row", { name: /27\/11\/2026 14:05/ });

    expect(within(row).getByText("Pedida por alguém")).toBeInTheDocument();
    expect(
      within(row).getByText("Falhou · vai tentar de novo"),
    ).toBeInTheDocument();
    expect(within(row).getByText("0 lidos · 0 alterados")).toBeInTheDocument();
    expect(within(row).getByText("ERP timeout")).toBeInTheDocument();
  });

  it("labels a rate-limited run without any waiting time", async () => {
    stubRuns([makeRun({ result: "RATE_LIMITED" })]);
    renderScreen();

    const row = await screen.findByRole("row", { name: /27\/11\/2026 14:05/ });

    expect(
      within(row).getByText("Limite de consultas ao ERP atingido"),
    ).toBeInTheDocument();
    expect(
      within(row).getByText("Limite de consultas ao ERP atingido").textContent,
    ).not.toMatch(/\d|segundo|minuto|hora/i);
  });

  it("labels partial runs and runs in progress", async () => {
    stubRuns([
      makeRun({ id: "p", result: "PARTIAL" }),
      makeRun({
        id: "r",
        startedAt: "2026-11-27T16:05:00.000Z",
        finishedAt: null,
        result: null,
      }),
    ]);
    renderScreen();

    const table = within(await screen.findByRole("table"));

    expect(table.getByText("Parcial")).toBeInTheDocument();
    expect(table.getByText("Em andamento")).toBeInTheDocument();
  });

  it("shows the error detail as plain text, never as markup", async () => {
    const markup = "<img src=x onerror=alert(1)> falhou";
    stubRuns([makeRun({ result: "FAILED", errorDetail: markup })]);
    renderScreen();

    const row = await screen.findByRole("row", { name: /27\/11\/2026 14:05/ });

    expect(within(row).getByText(markup)).toBeInTheDocument();
    expect(row.querySelector("img")).toBeNull();
  });

  it("truncates a long error detail to 200 characters", async () => {
    stubRuns([makeRun({ result: "FAILED", errorDetail: "x".repeat(500) })]);
    renderScreen();

    expect(await screen.findByText(`${"x".repeat(200)}…`)).toBeInTheDocument();
  });

  it("shows a loading message while the runs are pending", () => {
    server.use(http.get(RUNS_URL, () => new Promise<never>(() => {})));
    renderScreen();

    expect(screen.getByText("Carregando execuções…")).toBeInTheDocument();
  });

  it("says when there are no runs", async () => {
    stubRuns([]);
    renderScreen();

    expect(
      await screen.findByText("Nenhuma execução registrada."),
    ).toBeInTheDocument();
  });

  it("reports an unauthorized answer to the caller on 401", async () => {
    stubRuns({ message: "unauthorized" }, 401);
    const { onUnauthorized } = renderScreen();

    await vi.waitFor(() => expect(onUnauthorized).toHaveBeenCalledTimes(1));
  });

  it("offers a retry after a server error", async () => {
    let calls = 0;
    server.use(
      http.get(RUNS_URL, () => {
        calls += 1;
        return calls === 1
          ? new HttpResponse(null, { status: 500 })
          : HttpResponse.json([makeRun()]);
      }),
    );
    renderScreen();

    expect(
      await screen.findByText("Não foi possível carregar as execuções."),
    ).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "Tentar novamente" }),
    );

    expect(await screen.findByRole("table")).toBeInTheDocument();
  });

  it("treats an unknown result value as a failure to load", async () => {
    stubRuns([makeRun({ result: "CANCELLED" })]);
    renderScreen();

    expect(
      await screen.findByText("Não foi possível carregar as execuções."),
    ).toBeInTheDocument();
  });
});

describe("SyncRunsScreen refresh", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("refreshes every 10 seconds while a run is in progress", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let calls = 0;
    server.use(
      http.get(RUNS_URL, () => {
        calls += 1;
        return HttpResponse.json([
          calls === 1 ? makeRun({ finishedAt: null, result: null }) : makeRun(),
        ]);
      }),
    );
    renderScreen();

    await within(await screen.findByRole("table")).findByText("Em andamento");
    await vi.advanceTimersByTimeAsync(10_000);

    expect(await screen.findByText("OK")).toBeInTheDocument();
  });

  it("does not poll when every run has finished", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let calls = 0;
    server.use(
      http.get(RUNS_URL, () => {
        calls += 1;
        return HttpResponse.json([makeRun()]);
      }),
    );
    renderScreen();

    await screen.findByText("OK");
    await vi.advanceTimersByTimeAsync(60_000);

    expect(calls).toBe(1);
  });
});

function indicator(name: string) {
  const term = screen.getByText(name, { selector: "dt", exact: true });
  return term.parentElement!;
}

describe("SyncRunsScreen summary", () => {
  it("summarizes the latest run and history from one request", async () => {
    let calls = 0;
    server.use(
      http.get(apiUrl("api/v1/sync/status"), () =>
        HttpResponse.json({
          lastSuccessfulSyncAt: "2026-11-27T17:05:00Z",
          running: false,
          erpAvailable: true,
        }),
      ),
      http.get(RUNS_URL, () => {
        calls += 1;
        return HttpResponse.json([
          makeRun({
            id: "partial",
            startedAt: "2026-11-27T16:00:00Z",
            result: "PARTIAL",
          }),
          makeRun({ finishedAt: "2026-11-27T17:06:15Z" }),
          makeRun({
            id: "failed",
            startedAt: "2026-11-27T15:00:00Z",
            result: "FAILED",
          }),
        ]);
      }),
    );
    renderScreen();

    await screen.findByRole("table");
    expect(
      screen.getByText("Acompanhe a cópia dos dados do ERP para o portal."),
    ).toBeInTheDocument();
    const integration = within(
      screen.getByRole("region", { name: "Integração com o ERP" }),
    );
    expect(integration.getByRole("status")).toHaveTextContent(
      "Sincronizado com o ERP em 27/11/2026 14:05",
    );
    expect(
      integration.getByRole("img", { name: "Sincronizado" }),
    ).toBeInTheDocument();
    expect(indicator("Última sincronização")).toHaveTextContent(
      "27/11/2026 14:05",
    );
    expect(indicator("Última sincronização")).toHaveTextContent("Bem-sucedida");
    expect(indicator("Estado da execução")).toHaveTextContent("Concluída");
    expect(indicator("Estado da execução")).toHaveTextContent(
      "Automática · 27/11/2026 14:05",
    );
    expect(indicator("Duração")).toHaveTextContent("1 min 15 s");
    expect(indicator("Registros")).toHaveTextContent("120 lidos");
    expect(indicator("Registros")).toHaveTextContent(
      "7 alterados · 2 execuções com falha ou parciais no histórico",
    );
    expect(
      screen.getByRole("heading", { name: "Histórico de execuções" }),
    ).toBeInTheDocument();
    expect(calls).toBe(1);

    for (const name of [
      "Última sincronização",
      "Estado da execução",
      "Duração",
      "Registros",
    ]) {
      const card = indicator(name);
      expect(card.className).not.toMatch(/hover:/);
      expect(card.querySelector("button, a, [tabindex]")).toBeNull();
    }
  });

  it("shows empty indicators when no run is recorded", async () => {
    stubRuns([]);
    renderScreen();

    await screen.findByText("Nenhuma execução registrada.");
    expect(
      screen.getByRole("heading", { name: "Histórico de execuções" }),
    ).toBeInTheDocument();
    expect(indicator("Estado da execução")).toHaveTextContent(
      "Nenhuma execução registrada",
    );
    for (const name of ["Estado da execução", "Duração", "Registros"]) {
      expect(within(indicator(name)).getByText("—")).toBeInTheDocument();
    }
  });

  it.each(["FAILED", "RATE_LIMITED"] as const)(
    "shows the newest %s execution as failed when status is unavailable",
    async (result) => {
      server.use(
        http.get(apiUrl("api/v1/sync/status"), () =>
          HttpResponse.json({ status: 503 }, { status: 503 }),
        ),
      );
      stubRuns([makeRun({ result })]);
      renderScreen();

      await screen.findByRole("table");
      const panel = within(
        screen.getByRole("region", { name: "Integração com o ERP" }),
      );
      await panel.findByText("Status da sincronização indisponível");
      expect(
        panel.getByRole("img", { name: "Última sincronização falhou" }),
      ).toBeInTheDocument();
      expect(
        panel.getByText(
          "O estado vem do resultado da última execução, não de uma verificação do ERP neste momento.",
        ),
      ).toBeInTheDocument();
    },
  );

  it("shows progress on the integration panel and for a run without a finish time", async () => {
    server.use(
      http.get(apiUrl("api/v1/sync/status"), () =>
        HttpResponse.json({
          lastSuccessfulSyncAt: null,
          running: true,
          erpAvailable: null,
        }),
      ),
    );
    stubRuns([makeRun({ finishedAt: null, result: null })]);
    renderScreen();

    await screen.findByRole("table");
    const panel = within(
      screen.getByRole("region", { name: "Integração com o ERP" }),
    );
    const message = await panel.findByText("Sincronizando com o ERP…");
    expect(panel.getByRole("status")).toContainElement(message);
    expect(indicator("Estado da execução")).toHaveTextContent("Em andamento");
    expect(indicator("Duração")).toHaveTextContent("Em andamento");
  });
});
