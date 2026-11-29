import { QueryClient } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import type { JsonBodyType } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { server } from "@/shared/testing/msw/server";
import { apiUrl, createTestApiClient } from "@/shared/testing/test-api-client";
import { TestProviders } from "@/shared/testing/test-providers";

import { LastSyncBadge } from "../components/last-sync-badge";

const STATUS_URL = apiUrl("api/v1/sync/status");
const SYNCED = {
  lastSuccessfulSyncAt: "2026-11-27T17:05:00.000Z",
  running: false,
  erpAvailable: true,
};

function stubStatus(body: JsonBodyType, status = 200) {
  server.use(http.get(STATUS_URL, () => HttpResponse.json(body, { status })));
}

function renderBadge() {
  return render(
    <TestProviders>
      <LastSyncBadge apiClient={createTestApiClient()} />
    </TestProviders>,
  );
}

describe("LastSyncBadge", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date("2026-11-27T18:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("shows the synced message in a polite status region", async () => {
    stubStatus(SYNCED);
    renderBadge();

    const message = await screen.findByText(
      "Sincronizado com o ERP em 27/11/2026 14:05",
    );

    expect(screen.getByRole("status")).toContainElement(message);
  });

  it("shows a neutral message while the first answer is pending", () => {
    server.use(http.get(STATUS_URL, () => new Promise<never>(() => {})));
    renderBadge();

    expect(
      screen.getByText("Verificando sincronização com o ERP…"),
    ).toBeInTheDocument();
  });

  it("shows the outage message with only the time for data from today", async () => {
    stubStatus({ ...SYNCED, erpAvailable: false });
    renderBadge();

    expect(
      await screen.findByText("ERP fora do ar · dados de 14:05"),
    ).toBeInTheDocument();
  });

  it("shows the first-sync message when no run has finished", async () => {
    stubStatus({
      lastSuccessfulSyncAt: null,
      running: true,
      erpAvailable: null,
    });
    renderBadge();

    expect(
      await screen.findByText("Aguardando a primeira sincronização com o ERP"),
    ).toBeInTheDocument();
  });

  it("shows the unavailable message on a server error", async () => {
    stubStatus({ message: "boom" }, 500);
    renderBadge();

    expect(
      await screen.findByText("Status da sincronização indisponível"),
    ).toBeInTheDocument();
  });

  it("shows the unavailable message when the response breaks the contract", async () => {
    stubStatus({ ...SYNCED, lastSuccessfulSyncAt: "2026-11-27T17:05:00" });
    renderBadge();

    expect(
      await screen.findByText("Status da sincronização indisponível"),
    ).toBeInTheDocument();
  });

  it("updates the message after 60 seconds without a reload", async () => {
    let calls = 0;
    server.use(
      http.get(STATUS_URL, () => {
        calls += 1;
        return HttpResponse.json({ ...SYNCED, erpAvailable: calls === 1 });
      }),
    );
    renderBadge();

    await screen.findByText("Sincronizado com o ERP em 27/11/2026 14:05");
    await vi.advanceTimersByTimeAsync(60_000);

    expect(
      await screen.findByText("ERP fora do ar · dados de 14:05"),
    ).toBeInTheDocument();
  });

  it("keeps the last good message when a refresh fails", async () => {
    let calls = 0;
    server.use(
      http.get(STATUS_URL, () => {
        calls += 1;
        return calls === 1
          ? HttpResponse.json(SYNCED)
          : new HttpResponse(null, { status: 500 });
      }),
    );
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    render(
      <TestProviders queryClient={queryClient}>
        <LastSyncBadge apiClient={createTestApiClient()} />
      </TestProviders>,
    );

    await screen.findByText("Sincronizado com o ERP em 27/11/2026 14:05");
    await vi.advanceTimersByTimeAsync(60_000);
    // The refresh must really have failed before the message is checked.
    await vi.waitFor(() =>
      expect(queryClient.getQueryState(["erp-sync", "status"])?.status).toBe(
        "error",
      ),
    );

    expect(
      screen.getByText("Sincronizado com o ERP em 27/11/2026 14:05"),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Status da sincronização indisponível"),
    ).not.toBeInTheDocument();
  });
});
