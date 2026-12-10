import { act, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";

import { server } from "@/shared/testing/msw/server";

import {
  emptyReport,
  fileNames,
  makeCustomersFile,
  makeGroup,
  makeIssue,
  makeReport,
  makeTitlesFile,
  titlesWithoutCustomer,
} from "./fixtures";
import {
  block,
  card,
  cardNames,
  expectNoCard,
  failureTitle,
  findCard,
  groupNamed,
  groups,
  heading,
  idempotenceNote,
  line,
  metric,
  noAccess,
  noRun,
  noRunNote,
  renderLoaded,
  renderScreen,
  REPORT_URL,
  stubReport,
  summaryOf,
} from "./screen-harness";

const retryButton = () =>
  screen.queryByRole("button", { name: "Tentar novamente" });

const pending = () =>
  server.use(http.get(REPORT_URL, () => new Promise<never>(() => {})));

const expectHeading = () =>
  expect(
    screen.getByRole("heading", { level: 1, name: heading }),
  ).toBeInTheDocument();

const tags = ["Pendente", "Descartada", "Vale o ERP"];

describe("The report is requested once with the session", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("heads the screen with Carga do histórico", () => {
    pending();
    renderScreen();

    expectHeading();
  });

  it("One request", async () => {
    const { requests } = await renderLoaded(makeReport());

    expect(requests).toHaveLength(1);
    expect(requests[0]?.method).toBe("GET");
    expect(new URL(requests[0]!.url).search).toBe("");
    expect(requests[0]?.headers.get("Authorization")).toBeNull();
  });

  it("No automatic refresh", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { requests } = await renderLoaded(makeReport());

    await act(() => vi.advanceTimersByTimeAsync(60_000));

    expect(requests).toHaveLength(1);
  });
});

describe("Latest run and one card per spreadsheet", () => {
  it("Recording time: in America/Recife, with the idempotence sentence", async () => {
    const original = process.env.TZ;
    process.env.TZ = "America/Recife";

    try {
      await renderLoaded(makeReport());

      expect(
        screen.getByText("Última carga: 09/12/2026 às 18:05"),
      ).toBeInTheDocument();
      expect(screen.getByText(idempotenceNote)).toBeInTheDocument();
    } finally {
      if (original === undefined) delete process.env.TZ;
      else process.env.TZ = original;
    }
  });

  it.each([
    ["UTC", "Última carga: 09/12/2026 às 21:05"],
    ["Asia/Tokyo", "Última carga: 10/12/2026 às 06:05"],
  ])(
    "Recording time: in the viewer's time zone %s, not a fixed one",
    async (timeZone, expected) => {
      const original = process.env.TZ;
      process.env.TZ = timeZone;

      try {
        await renderLoaded(makeReport());

        expect(screen.getByText(expected)).toBeInTheDocument();
      } finally {
        if (original === undefined) delete process.env.TZ;
        else process.env.TZ = original;
      }
    },
  );

  it("Three files: one card each, in the order received, headed by the file name", async () => {
    await renderLoaded(makeReport());

    expect(cardNames()).toEqual([...fileNames]);
    for (const name of fileNames) {
      expect(
        within(card(name)).getByRole("heading", { name }),
      ).toBeInTheDocument();
    }
  });

  it("keeps the order received when it differs from the name order", async () => {
    await renderLoaded(makeReport([makeTitlesFile(), makeCustomersFile()]));

    expect(cardNames()).toEqual(["titulos.csv", "Clientes - Comercial.xlsx"]);
  });

  it("Numbers of a card: four numbers with the thousands separator", async () => {
    await renderLoaded(makeReport());
    const titles = card("titulos.csv");

    expect(
      within(titles)
        .getAllByRole("term")
        .map((term) => term.textContent),
    ).toEqual(["Lidas", "Carregadas", "Descartadas", "Pendentes"]);
    expect(metric(titles, "Lidas")).toEqual(["8.313"]);
    expect(metric(titles, "Carregadas")).toEqual(["8.216", "364 com correção"]);
    expect(metric(titles, "Descartadas")).toEqual(["43"]);
    expect(metric(titles, "Pendentes")).toEqual(["54"]);

    const orders = card("Pedidos 2025-2026 - Comercial.xlsx");
    expect(metric(orders, "Lidas")).toEqual(["15.359"]);
    expect(metric(orders, "Carregadas")).toEqual([
      "15.329",
      "777 com correção",
    ]);
    expect(metric(orders, "Pendentes")).toEqual(["0"]);
  });

  it("says Nenhuma com correção when no loaded row was corrected", async () => {
    await renderLoaded(
      makeReport([
        makeTitlesFile({ correctedCount: 0, correctionsByType: [] }),
      ]),
    );

    expect(metric(card("titulos.csv"), "Carregadas")).toEqual([
      "8.216",
      "Nenhuma com correção",
    ]);
  });
});

describe("Corrections and problems by type", () => {
  it("keeps the order received even when it is not sorted", async () => {
    const unsorted = [
      makeIssue({
        id: "00000000-0000-4000-8000-000000000900",
        rowNumber: 900,
        key: "900001",
      }),
      makeIssue(),
    ];
    await renderLoaded(
      makeReport([
        makeTitlesFile({
          correctionsByType: [
            {
              correctionType: "status_reconciled_from_payment_date",
              count: 64,
            },
            { correctionType: "customer_resolved_by_name", count: 300 },
          ],
          issueGroups: [makeGroup({ count: 2, issues: unsorted })],
        }),
      ]),
    );

    const items = within(
      block(card("titulos.csv"), "Correções por tipo"),
    ).getAllByRole("listitem");
    expect(items[0]).toHaveTextContent(
      line("Status corrigido pela data de pagamento", "64"),
    );
    expect(items[1]).toHaveTextContent(
      line("Cliente identificado pelo nome", "300"),
    );
    const group = groupNamed(card("titulos.csv"), "Título sem cliente");
    await userEvent.setup().click(summaryOf(group));
    expect(
      within(group)
        .getAllByRole("button", { name: /^Linha / })
        .map((button) => button.textContent),
    ).toEqual(["Linha 900 · 900001", "Linha 415 · 894362"]);
  });

  it("Corrections by type: label and count, in the order received", async () => {
    await renderLoaded(makeReport());

    const items = within(
      block(card("titulos.csv"), "Correções por tipo"),
    ).getAllByRole("listitem");
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent(
      line("Cliente identificado pelo nome", "300"),
    );
    expect(items[1]).toHaveTextContent(
      line("Status corrigido pela data de pagamento", "64"),
    );
  });

  it("Problems grouped by type: label, outcome tag and count, in the order received", async () => {
    await renderLoaded(makeReport());

    const summaries = groups(card("titulos.csv")).map(summaryOf);
    expect(summaries).toHaveLength(4);
    expect(summaries[0]).toHaveTextContent(
      line("Título sem cliente", "Pendente", "36"),
    );
    expect(summaries[1]).toHaveTextContent(
      line("Linha repetida", "Descartada", "37"),
    );
    expect(summaries[2]).toHaveTextContent(
      line("Lançamento de estorno conciliado", "Descartada", "6"),
    );
    expect(summaries[3]).toHaveTextContent(
      line("Título repetido com valores diferentes", "Pendente", "18"),
    );
  });

  it("ERP divergence: Vale o ERP", async () => {
    await renderLoaded(makeReport());
    const customers = card("Clientes - Comercial.xlsx");

    expect(
      summaryOf(groupNamed(customers, "Limite diferente do ERP (vale o ERP)")),
    ).toHaveTextContent(
      line("Limite diferente do ERP (vale o ERP)", "Vale o ERP", "2"),
    );
    expect(
      within(block(customers, "Correções por tipo")).getByRole("listitem"),
    ).toHaveTextContent(line("Limite diferente do ERP (vale o ERP)", "2"));
  });

  it("Group opens to its problems, each as Linha N · key, in the order received", async () => {
    await renderLoaded(makeReport());
    const group = groupNamed(card("titulos.csv"), "Título sem cliente");
    const first = within(group).getByRole("button", {
      name: "Linha 415 · 894362",
    });

    expect(group).not.toHaveAttribute("open");
    expect(first).not.toBeVisible();

    await userEvent.setup().click(summaryOf(group));

    expect(group).toHaveAttribute("open");
    expect(first).toBeVisible();
    expect(
      within(group)
        .getAllByRole("button", { name: /^Linha / })
        .map((button) => button.textContent),
    ).toEqual(
      titlesWithoutCustomer.map(
        ({ rowNumber, key }) => `Linha ${rowNumber} · ${key}`,
      ),
    );
    expect(titlesWithoutCustomer).toHaveLength(36);
  });

  it("shows only Linha N for a problem without key", async () => {
    await renderLoaded(
      makeReport([
        makeTitlesFile({
          issueGroups: [
            makeGroup({
              problemType: "discarded_noise_row",
              outcome: "DISCARDED",
              issues: [makeIssue({ rowNumber: 37, key: null })],
            }),
          ],
        }),
      ]),
    );
    const group = groupNamed(card("titulos.csv"), "Linha vazia ou de total");

    await userEvent.setup().click(summaryOf(group));

    expect(
      within(group).getByRole("button", { name: /^Linha / }),
    ).toHaveTextContent(/^Linha 37$/);
  });

  it("Unknown code: shown as the code itself, with no tag for an empty outcome", async () => {
    await renderLoaded(
      makeReport([
        makeTitlesFile({
          correctionsByType: [{ correctionType: "new_correction", count: 4 }],
          issueGroups: [
            makeGroup({
              problemType: "new_reason_code",
              outcome: null,
              count: 5,
            }),
          ],
        }),
      ]),
    );
    const titles = card("titulos.csv");
    const summary = summaryOf(groupNamed(titles, "new_reason_code"));

    expect(summary).toHaveTextContent(line("new_reason_code", "5"));
    for (const tag of tags) {
      expect(summary).not.toHaveTextContent(tag);
    }
    expect(
      within(block(titles, "Correções por tipo")).getByRole("listitem"),
    ).toHaveTextContent(line("new_correction", "4"));
  });

  it("File without problems or corrections", async () => {
    await renderLoaded(
      makeReport([
        makeTitlesFile({
          correctedCount: 0,
          correctionsByType: [],
          issueGroups: [],
        }),
      ]),
    );
    const titles = card("titulos.csv");

    expect(
      within(block(titles, "Correções por tipo")).getByText("Nenhuma correção"),
    ).toBeInTheDocument();
    expect(
      within(block(titles, "Problemas por tipo")).getByText(
        "Nenhum problema registrado",
      ),
    ).toBeInTheDocument();
    expect(groups(titles)).toHaveLength(0);
  });
});

describe("Report states", () => {
  it("Loading: announced as a status, with no card", () => {
    pending();
    renderScreen();

    expectHeading();
    expect(screen.getByRole("status")).toHaveTextContent(
      "Carregando a carga do histórico…",
    );
    expectNoCard();
    expect(screen.queryByText(/^Última carga/)).toBeNull();
  });

  it("No run recorded", async () => {
    stubReport(emptyReport);
    renderScreen();

    expect(await screen.findByText(noRun)).toBeInTheDocument();
    expect(screen.getByText(noRunNote)).toBeInTheDocument();
    expectHeading();
    expectNoCard();
    expect(screen.queryByText(/^Última carga/)).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("Failure and retry", async () => {
    let attempts = 0;
    server.use(
      http.get(REPORT_URL, () => {
        attempts += 1;

        return attempts === 1
          ? HttpResponse.json({ message: "SERVER DETAIL" }, { status: 500 })
          : HttpResponse.json(makeReport());
      }),
    );
    renderScreen();

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(failureTitle);
    expect(screen.queryByText(/SERVER DETAIL/)).toBeNull();
    expectNoCard();
    expect(attempts).toBe(1);

    await userEvent.setup().click(retryButton()!);

    expect(await findCard("titulos.csv")).toBeInTheDocument();
    expect(cardNames()).toEqual([...fileNames]);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(attempts).toBe(2);
  });

  it.each([
    [
      "Response outside the contract: a negative count",
      makeReport([makeCustomersFile(), makeTitlesFile({ pendingCount: -1 })]),
    ],
    [
      "a run null with files",
      makeReport([makeCustomersFile(), makeTitlesFile()], null),
    ],
    [
      "an unknown outcome",
      makeReport([
        makeCustomersFile(),
        makeTitlesFile({ issueGroups: [makeGroup({ outcome: "RESOLVED" })] }),
      ]),
    ],
  ])("%s: shows the failure and no card", async (_, body) => {
    stubReport(body);
    renderScreen();

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(failureTitle);
    expect(retryButton()).toBeInTheDocument();
    // The good file beside the bad one is not shown either.
    expectNoCard();
    expect(screen.queryByText(/^Última carga/)).toBeNull();
  });

  it("Session ended: reports it to the application and shows no card", async () => {
    stubReport({ status: 401 }, 401);
    const { onUnauthorized } = renderScreen();

    await vi.waitFor(() => expect(onUnauthorized).toHaveBeenCalledTimes(1));
    expectNoCard();
  });

  it("Role changed during the session: no access and no card", async () => {
    stubReport({ status: 403 }, 403);
    const { onUnauthorized } = renderScreen();

    expect(await screen.findByText(noAccess)).toBeInTheDocument();
    expectHeading();
    expectNoCard();
    expect(screen.queryByText(failureTitle)).toBeNull();
    expect(retryButton()).toBeNull();
    await vi.waitFor(() => expect(onUnauthorized).toHaveBeenCalledTimes(1));
  });
});
