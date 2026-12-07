import { QueryClient } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { http, HttpResponse } from "msw";
import type { JsonBodyType } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { server } from "@/shared/testing/msw/server";
import { apiUrl, createTestApiClient } from "@/shared/testing/test-api-client";
import { TestProviders } from "@/shared/testing/test-providers";

import { LastSyncBadge } from "../components/last-sync-badge";

const STATUS_URL = apiUrl("api/v1/sync/status");
const syncedMessage = "ERP sincronizado em 27/11/2026 14:05";
const runningMessage = "Sincronizando com o ERP…";
const pendingMessage = "Verificando sincronização com o ERP…";
const unavailableMessage = "Status da sincronização indisponível";
const SYNCED = {
  lastSuccessfulSyncAt: "2026-11-27T17:05:00.000Z",
  running: false,
  erpAvailable: true,
};

function stubStatus(body: JsonBodyType, status = 200) {
  server.use(http.get(STATUS_URL, () => HttpResponse.json(body, { status })));
}

function renderBadge(detailsHref?: string) {
  const details = detailsHref ? { detailsHref } : {};
  return render(
    <TestProviders>
      <MemoryRouter>
        <LastSyncBadge apiClient={createTestApiClient()} {...details} />
        <button type="button">Outside</button>
      </MemoryRouter>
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

    expect(
      await screen.findByRole("button", { name: syncedMessage }),
    ).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByRole("status")).toHaveTextContent(syncedMessage);
  });

  it("shows a neutral message while the first answer is pending", () => {
    server.use(http.get(STATUS_URL, () => new Promise<never>(() => {})));
    renderBadge();

    expect(
      screen.getByRole("button", { name: pendingMessage }),
    ).toBeInTheDocument();
  });

  it("shows the outage message with only the time for data from today", async () => {
    stubStatus({ ...SYNCED, erpAvailable: false });
    renderBadge();

    expect(
      await screen.findByRole("button", {
        name: "ERP fora do ar · dados de 14:05",
      }),
    ).toBeInTheDocument();
  });

  it("shows the first-sync message when no run has finished", async () => {
    stubStatus({
      lastSuccessfulSyncAt: null,
      running: false,
      erpAvailable: null,
    });
    renderBadge();

    expect(
      await screen.findByRole("button", {
        name: "Aguardando a primeira sincronização com o ERP",
      }),
    ).toBeInTheDocument();
  });

  it("shows the unavailable message on a server error", async () => {
    stubStatus({ message: "boom" }, 500);
    renderBadge();

    expect(
      await screen.findByRole("button", { name: unavailableMessage }),
    ).toBeInTheDocument();
  });

  it("shows the unavailable message when the response breaks the contract", async () => {
    stubStatus({ ...SYNCED, lastSuccessfulSyncAt: "2026-11-27T17:05:00" });
    renderBadge();

    expect(
      await screen.findByRole("button", { name: unavailableMessage }),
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

    await screen.findByRole("button", { name: syncedMessage });
    await vi.advanceTimersByTimeAsync(60_000);

    expect(
      await screen.findByRole("button", {
        name: "ERP fora do ar · dados de 14:05",
      }),
    ).toBeInTheDocument();
  });

  it.each([SYNCED.lastSuccessfulSyncAt, null])(
    "shows progress with previous successful sync %s",
    async (lastSuccessfulSyncAt) => {
      stubStatus({ lastSuccessfulSyncAt, erpAvailable: false, running: true });
      renderBadge();
      expect(
        await screen.findByRole("button", { name: runningMessage }),
      ).toBeInTheDocument();
      expect(screen.getByRole("status")).toHaveTextContent(runningMessage);
      expect(
        screen.queryByRole("button", {
          name: /ERP sincronizado em|ERP fora do ar/,
        }),
      ).not.toBeInTheDocument();
    },
  );

  it("updates the header when a run finishes at the next poll", async () => {
    let calls = 0;
    server.use(
      http.get(STATUS_URL, () =>
        HttpResponse.json(
          ++calls === 1
            ? { ...SYNCED, running: true }
            : { ...SYNCED, lastSuccessfulSyncAt: "2026-11-27T18:00:00Z" },
        ),
      ),
    );
    renderBadge();

    await screen.findByRole("button", { name: runningMessage });
    await vi.advanceTimersByTimeAsync(60_000);
    expect(
      await screen.findByRole("button", {
        name: "ERP sincronizado em 27/11/2026 15:00",
      }),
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

    await screen.findByRole("button", { name: syncedMessage });
    await vi.advanceTimersByTimeAsync(60_000);
    // The refresh must really have failed before the message is checked.
    await vi.waitFor(() =>
      expect(queryClient.getQueryState(["erp-sync", "status"])?.status).toBe(
        "error",
      ),
    );

    expect(
      screen.getByRole("button", { name: syncedMessage }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: unavailableMessage }),
    ).not.toBeInTheDocument();
  });
});

describe("sync details", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date("2026-11-27T18:00:00Z"));
  });
  afterEach(() => vi.useRealTimers());

  it.each([
    {
      scenario: "recent",
      status: SYNCED,
      buttonName: syncedMessage,
      image: "Sincronizado",
      note: "Os dados do portal foram sincronizados a partir do ERP.",
      lastSync: "27/11/2026 14:05",
    },
    {
      scenario: "old",
      status: { ...SYNCED, lastSuccessfulSyncAt: "2026-11-25T17:05:00Z" },
      buttonName: "ERP sincronizado em 25/11/2026 14:05",
      image: "Sincronizado",
      note: "A última sincronização foi há mais de um dia.",
      lastSync: "25/11/2026 14:05",
    },
    {
      scenario: "unknown",
      status: { ...SYNCED, lastSuccessfulSyncAt: null },
      buttonName: "Aguardando a primeira sincronização com o ERP",
      image: "Estado desconhecido",
      note: "Ainda não há sincronização concluída.",
      lastSync: "Nenhuma ainda",
    },
    {
      scenario: "unavailable",
      status: null,
      code: 500,
      buttonName: unavailableMessage,
      image: "Estado desconhecido",
      note: "Não foi possível consultar o estado da sincronização agora.",
      lastSync: "Nenhuma ainda",
    },
    {
      scenario: "pending",
      status: null,
      buttonName: pendingMessage,
      image: "Estado desconhecido",
      note: "Verificando a sincronização…",
      lastSync: "Nenhuma ainda",
    },
  ])(
    "describes the $scenario status in the details",
    async ({ status, code, buttonName, image, note, lastSync }) => {
      if (status === null && code === undefined) {
        server.use(http.get(STATUS_URL, () => new Promise<never>(() => {})));
      } else {
        stubStatus(status, code);
      }
      renderBadge();
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      const trigger = await screen.findByRole("button", {
        name: buttonName,
      });
      await user.click(trigger);

      const panel = screen.getByRole("dialog", { name: "Conexão com o ERP" });
      expect(trigger).toHaveAttribute("aria-expanded", "true");
      expect(trigger).toHaveAttribute("aria-controls", panel.id);
      expect(
        within(panel).getByRole("img", { name: image }),
      ).toBeInTheDocument();
      expect(
        within(panel).getByText("Última sincronização bem-sucedida"),
      ).toBeInTheDocument();
      expect(within(panel).getByText(lastSync)).toBeInTheDocument();
      expect(within(panel).getByText(note)).toBeInTheDocument();
      expect(
        within(panel).queryByRole("link", { name: /Ver execuções/ }),
      ).not.toBeInTheDocument();
    },
  );

  it("offers the provided runs link and closes by Escape, outside press or focus loss", async () => {
    stubStatus(SYNCED);
    renderBadge("/sincronizacao");
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const trigger = await screen.findByRole("button", { name: syncedMessage });
    const panel = () =>
      screen.queryByRole("dialog", { name: "Conexão com o ERP" });

    trigger.focus();
    await user.keyboard("{Enter}");
    const link = screen.getByRole("link", { name: /Ver execuções/ });
    expect(link).toHaveAttribute("href", "/sincronizacao");
    await user.tab();
    expect(link).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(panel()).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    expect(trigger).toHaveAttribute("aria-expanded", "false");

    await user.click(trigger);
    expect(panel()).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Outside" }));
    expect(panel()).not.toBeInTheDocument();

    await user.click(trigger);
    expect(panel()).toBeInTheDocument();
    await user.tab();
    await user.tab();
    expect(screen.getByRole("button", { name: "Outside" })).toHaveFocus();
    expect(panel()).not.toBeInTheDocument();
  });
});
