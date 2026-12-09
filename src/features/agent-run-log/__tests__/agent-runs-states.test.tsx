import { act, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";

import { server } from "@/shared/testing/msw/server";

import { emptyHistory, makeHistory, makeRun } from "./fixtures";
import {
  countNote,
  historyRegion,
  historyTable,
  renderLoaded,
  renderScreen,
  RUNS_URL,
  stubRuns,
} from "./screen-harness";

const failureTitle = "Não foi possível carregar as execuções.";
const noAccess = "Você não tem acesso a esta página";

const retryButton = () =>
  screen.queryByRole("button", { name: "Tentar novamente" });

function expectNoRuns() {
  expect(screen.queryByRole("table")).toBeNull();
  expect(screen.queryByText("08/12/2026")).toBeNull();
}

function expectNoIndicators() {
  expect(screen.queryByText("Custo médio por documento")).toBeNull();
  expect(screen.queryByText("Execuções concluídas")).toBeNull();
}

describe("Runs are requested once with the session", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("heads the screen with its title and subtitle", () => {
    server.use(http.get(RUNS_URL, () => new Promise<never>(() => {})));
    renderScreen();

    expect(
      screen.getByRole("heading", { level: 1, name: "Execuções do agente" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Veja o que o agente de triagem fez em cada documento e quanto custou.",
      ),
    ).toBeInTheDocument();
  });

  it("One request without limit", async () => {
    const requests = stubRuns(makeHistory());
    renderScreen();
    await screen.findByText(countNote);

    expect(requests).toHaveLength(1);
    expect(new URL(requests[0]!.url).search).toBe("");
    expect(requests[0]?.headers.get("Authorization")).toBeNull();
  });

  it("No automatic refresh", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const requests = stubRuns(makeHistory());
    renderScreen();
    await screen.findByText(countNote);

    await act(() => vi.advanceTimersByTimeAsync(60_000));

    expect(requests).toHaveLength(1);
  });
});

describe("Loading, failure, and session states", () => {
  it("Still loading", () => {
    server.use(http.get(RUNS_URL, () => new Promise<never>(() => {})));
    const { container } = renderScreen();

    const history = historyRegion();
    expect(within(history).getByRole("status")).toHaveTextContent(
      "Carregando execuções…",
    );
    // Decorative placeholders for the indicators and for the rows.
    const placeholders = [
      ...container.querySelectorAll("div[aria-hidden='true']"),
    ].filter((element) => element.children.length > 0);
    expect(placeholders.some((element) => history.contains(element))).toBe(
      true,
    );
    expect(placeholders.some((element) => !history.contains(element))).toBe(
      true,
    );
    expectNoRuns();
    expect(screen.queryByText(countNote)).toBeNull();
    expect(screen.queryByText(/US\$|\d de \d/)).toBeNull();
  });

  it("Server error and retry", async () => {
    let attempts = 0;
    server.use(
      http.get(RUNS_URL, () => {
        attempts += 1;

        return attempts === 1
          ? HttpResponse.json({ message: "SERVER DETAIL" }, { status: 500 })
          : HttpResponse.json(makeHistory());
      }),
    );
    renderScreen();

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(failureTitle);
    expect(alert).toHaveTextContent(
      "O servidor não conseguiu responder corretamente.",
    );
    expect(screen.queryByText(/SERVER DETAIL/)).toBeNull();
    expect(historyRegion()).toContainElement(alert);
    expectNoIndicators();
    expect(screen.queryByText(countNote)).toBeNull();
    expect(attempts).toBe(1);

    await userEvent.setup().click(retryButton()!);

    expect(await screen.findByRole("table")).toBeInTheDocument();
    expect(screen.getByText("Custo médio por documento")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(attempts).toBe(2);
  });

  it("Refused request", async () => {
    stubRuns({ message: "bad limit" }, 400);
    renderScreen();

    expect(await screen.findByRole("alert")).toHaveTextContent(failureTitle);
    expect(retryButton()).toBeNull();
  });

  it("Empty history state", async () => {
    await renderLoaded(emptyHistory);
    const history = within(historyRegion());

    expect(history.getByText("0 execuções registradas.")).toBeInTheDocument();
    expect(
      history.getByText("Nenhuma execução registrada."),
    ).toBeInTheDocument();
    expect(
      history.getByText(
        "As execuções aparecem aqui assim que o agente ler um documento.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("Session ended: reports it to the application and renders no run", async () => {
    stubRuns({ status: 401 }, 401);
    const { onUnauthorized } = renderScreen();

    await vi.waitFor(() => expect(onUnauthorized).toHaveBeenCalledTimes(1));
    expectNoRuns();
    expectNoIndicators();
  });

  it("Access refused by the server", async () => {
    stubRuns({ status: 403 }, 403);
    const { onUnauthorized } = renderScreen();

    expect(await screen.findByText(noAccess)).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1, name: "Execuções do agente" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "Histórico de execuções" }),
    ).toBeNull();
    expectNoIndicators();
    expect(retryButton()).toBeNull();
    await vi.waitFor(() => expect(onUnauthorized).toHaveBeenCalledTimes(1));
  });
});

describe("Only responses that match the contract are shown", () => {
  it.each([
    ["Unknown result", { result: "cancelled" }],
    ["Fractional cost", { estimatedCostMicrocents: 1.5 }],
    ["Date without offset", { startedAt: "2026-12-08T15:55:17" }],
    ["Refused name too long", { toolsRefused: ["x".repeat(65)] }],
  ])("%s", async (_, overrides) => {
    // A good run beside the bad one is not shown either.
    stubRuns(
      makeHistory([makeRun({ id: "good" }), makeRun(overrides)], 1785000),
    );
    renderScreen();

    expect(await screen.findByRole("alert")).toHaveTextContent(failureTitle);
    expectNoRuns();
    expectNoIndicators();
    expect(screen.queryByText(/US\$/)).toBeNull();
  });
});

describe("Accessible history", () => {
  it("Failure is announced", async () => {
    stubRuns({ status: 500 }, 500);
    renderScreen();

    expect(await screen.findByRole("alert")).toHaveTextContent(failureTitle);
    expect(retryButton()).toHaveAttribute("type", "button");
  });

  it.each([
    {
      state: "the table",
      body: makeHistory(),
      status: 200,
      find: () => historyTable(),
    },
    {
      state: "the empty history",
      body: emptyHistory,
      status: 200,
      find: () => screen.getByText("Nenhuma execução registrada."),
    },
    {
      state: "the failure",
      body: { status: 500 },
      status: 500,
      find: () => screen.getByRole("alert"),
    },
  ])(
    "moves the focus to $state without scrolling",
    async ({ body, status, find }) => {
      const focus = vi.spyOn(HTMLElement.prototype, "focus");
      stubRuns(body, status);
      renderScreen();

      await vi.waitFor(() => {
        expect(document.activeElement).not.toBe(document.body);
        expect(document.activeElement).toContainElement(find());
      });
      expect(focus).toHaveBeenLastCalledWith({ preventScroll: true });
      focus.mockRestore();
    },
  );
});
