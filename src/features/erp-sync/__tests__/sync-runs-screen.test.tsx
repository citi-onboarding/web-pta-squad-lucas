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
  const onSubmitToken = vi.fn();
  const onTokenRejected = vi.fn();

  render(
    <TestProviders>
      <SyncRunsScreen
        client={createTestApiClient()}
        tokenRejected={false}
        onSubmitToken={onSubmitToken}
        onTokenRejected={onTokenRejected}
        {...props}
      />
    </TestProviders>,
  );

  return { onSubmitToken, onTokenRejected };
}

describe("SyncRunsScreen without a token", () => {
  it("asks for the token and does not request the runs", () => {
    let requests = 0;
    server.use(
      http.get(RUNS_URL, () => {
        requests += 1;
        return HttpResponse.json([]);
      }),
    );
    renderScreen({ client: null });

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Sincronização com o ERP",
      }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Token de administrador")).toHaveAttribute(
      "type",
      "password",
    );
    expect(requests).toBe(0);
  });

  it("hands the typed token to the caller", async () => {
    const { onSubmitToken } = renderScreen({ client: null });

    await userEvent.type(
      screen.getByLabelText("Token de administrador"),
      "abc123",
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Carregar execuções" }),
    );

    expect(onSubmitToken).toHaveBeenCalledWith("abc123");
  });

  it("explains that the token was rejected", () => {
    renderScreen({ client: null, tokenRejected: true });

    expect(
      screen.getByText(
        "Token recusado. Informe o token de administrador novamente.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Token de administrador")).toBeInTheDocument();
  });
});

describe("SyncRunsScreen with a token", () => {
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

    await screen.findByRole("table");

    expect(screen.getByText("Parcial")).toBeInTheDocument();
    expect(screen.getByText("Em andamento")).toBeInTheDocument();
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

  it("reports a rejected token to the caller on 401", async () => {
    stubRuns({ message: "unauthorized" }, 401);
    const { onTokenRejected } = renderScreen();

    await vi.waitFor(() => expect(onTokenRejected).toHaveBeenCalledTimes(1));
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

    await screen.findByText("Em andamento");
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
