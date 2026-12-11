import { act, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";

import { server } from "@/shared/testing/msw/server";

import {
  emptyReport,
  makeCustomersFile,
  makeEmptyFile,
  makeGroup,
  makeIssue,
  makeIssues,
  makeOrdersFile,
  makeReport,
  makeTitlesFile,
  makeUnknownFile,
  titlesWithoutCustomer,
} from "./fixtures";
import {
  analysis,
  block,
  chooseFile,
  correctionRows,
  currentFileButtons,
  expectNoReport,
  failureTitle,
  fileButton,
  fileButtons,
  fileRows,
  filesTable,
  findOverview,
  groupToggle,
  groupToggles,
  heading,
  idempotenceNote,
  isBefore,
  line,
  metric,
  noAccess,
  noRun,
  noRunNote,
  oldIdempotenceNote,
  openGroup,
  overview,
  queryAnalysis,
  recordRows,
  renderLoaded,
  renderScreen,
  REPORT_URL,
  segment,
  segments,
  stripValue,
  stubReport,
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

describe("Latest run and load overview", () => {
  it("Recording time: in America/Recife", async () => {
    const original = process.env.TZ;
    process.env.TZ = "America/Recife";

    try {
      await renderLoaded(makeReport());

      expect(
        screen.getByText("Última carga: 09/12/2026 às 18:05"),
      ).toBeInTheDocument();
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

  it("Totals of the run: the overview counts the files and shows the four totals", async () => {
    await renderLoaded(makeReport());
    const band = overview();

    expect(within(band).getByText("3 arquivos processados")).toBeVisible();
    expect(
      within(band)
        .getAllByRole("term")
        .map((term) => term.textContent),
    ).toEqual([
      "Linhas lidas",
      "Linhas carregadas",
      "Linhas descartadas",
      "Linhas pendentes",
    ]);
    expect(metric(band, "Linhas lidas")).toEqual(["23.811"]);
    expect(metric(band, "Linhas carregadas")).toEqual(["23.665"]);
    expect(metric(band, "Linhas descartadas")).toEqual(["89"]);
    expect(metric(band, "Linhas pendentes")).toEqual(["57"]);
  });

  it("Totals of the run: the share of loaded rows and the corrected rows", async () => {
    await renderLoaded(makeReport());
    const band = overview();

    expect(
      within(band).getByText("99,39% das linhas carregadas"),
    ).toBeVisible();
    expect(
      within(band).getByText("1.143 linhas carregadas com correção"),
    ).toBeVisible();
  });

  it("says 1 arquivo processado for one file", async () => {
    await renderLoaded(makeReport([makeTitlesFile()]));

    expect(within(overview()).getByText("1 arquivo processado")).toBeVisible();
    expect(within(overview()).queryByText(/arquivos processados/)).toBeNull();
  });

  it("says 1 linha carregada com correção for one corrected row", async () => {
    await renderLoaded(
      makeReport([
        makeTitlesFile({
          correctedCount: 1,
          correctionsByType: [
            { correctionType: "customer_resolved_by_name", count: 1 },
          ],
        }),
      ]),
    );

    expect(
      within(overview()).getByText("1 linha carregada com correção"),
    ).toBeVisible();
    expect(within(overview()).queryByText(/linhas carregadas com/)).toBeNull();
  });

  it("says Nenhuma linha carregada com correção when no row was corrected", async () => {
    await renderLoaded(
      makeReport([
        makeTitlesFile({ correctedCount: 0, correctionsByType: [] }),
      ]),
    );

    expect(
      within(overview()).getByText("Nenhuma linha carregada com correção"),
    ).toBeVisible();
  });

  it("Corrected rows are not the sum of the corrections: 777, not 789", async () => {
    await renderLoaded(makeReport([makeOrdersFile()]));
    const band = overview();

    expect(
      within(band).getByText("777 linhas carregadas com correção"),
    ).toBeVisible();
    expect(within(band).queryByText(/789/)).toBeNull();
  });

  it("The bar keeps the real proportions: three parts sized by the real counts", async () => {
    await renderLoaded(makeReport());
    const band = overview();

    expect(segment(band, "loaded")?.style.flexGrow).toBe("23665");
    expect(segment(band, "discarded")?.style.flexGrow).toBe("89");
    expect(segment(band, "pending")?.style.flexGrow).toBe("57");
    expect(segments(band)).toHaveLength(3);
  });

  it("The bar is hidden from assistive technology, since the text carries the meaning", async () => {
    await renderLoaded(makeReport());

    for (const part of segments(overview())) {
      expect(part.closest('[aria-hidden="true"]')).not.toBeNull();
    }
  });

  it("No row read: every total is 0, no share is shown and the bar is empty", async () => {
    await renderLoaded(makeReport([makeEmptyFile()]));
    const band = overview();

    expect(metric(band, "Linhas lidas")).toEqual(["0"]);
    expect(metric(band, "Linhas carregadas")).toEqual(["0"]);
    expect(metric(band, "Linhas descartadas")).toEqual(["0"]);
    expect(metric(band, "Linhas pendentes")).toEqual(["0"]);
    expect(within(band).queryByText(/% das linhas carregadas/)).toBeNull();
    expect(segments(band).every((part) => part.style.flexGrow === "0")).toBe(
      true,
    );
  });

  it("Idempotence note: the end of the page says it, and the old sentence is gone", async () => {
    await renderLoaded(makeReport());
    const note = screen.getByText(idempotenceNote);

    expect(note).toBeInTheDocument();
    expect(screen.queryByText(oldIdempotenceNote)).toBeNull();
    expect(isBefore(analysis("Clientes"), note)).toBe(true);
  });

  it("orders the page: overview, files, analysis", async () => {
    await renderLoaded(makeReport());

    expect(isBefore(overview(), filesTable())).toBe(true);
    expect(isBefore(filesTable(), analysis("Clientes"))).toBe(true);
  });
});

describe("Source files and the selected file", () => {
  it("Three files: Arquivos de origem lists the source names and file names in the order received", async () => {
    await renderLoaded(makeReport());

    expect(
      within(filesTable())
        .getAllByRole("columnheader")
        .map((header) => header.textContent)
        .filter(Boolean),
    ).toEqual(["Arquivo", "Carregadas", "Descartadas", "Pendentes"]);
    const rows = fileRows();
    expect(rows).toHaveLength(3);
    expect(rows[0]?.children[0]).toHaveTextContent(
      line("Clientes", "Clientes - Comercial.xlsx"),
    );
    expect(rows[1]?.children[0]).toHaveTextContent(
      line("Pedidos", "Pedidos 2025-2026 - Comercial.xlsx"),
    );
    expect(rows[2]?.children[0]).toHaveTextContent(
      line("Títulos", "titulos.csv"),
    );
  });

  it("keeps the order received when it differs from the name order", async () => {
    await renderLoaded(makeReport([makeTitlesFile(), makeCustomersFile()]));

    expect(fileButtons().map((button) => button.textContent)).toEqual([
      expect.stringMatching(/^Títulos/),
      expect.stringMatching(/^Clientes/),
    ]);
    expect(currentFileButtons()).toHaveLength(1);
    expect(currentFileButtons()[0]).toHaveAccessibleName(/^Títulos/);
    expect(analysis("Títulos")).toBeInTheDocument();
  });

  it("Three files: each row has a button named by its source name, and Clientes is the current file", async () => {
    await renderLoaded(makeReport());

    expect(fileButtons()).toHaveLength(3);
    expect(fileButton("Clientes")).toBeInTheDocument();
    expect(fileButton("Pedidos")).toBeInTheDocument();
    expect(fileButton("Títulos")).toBeInTheDocument();
    expect(currentFileButtons()).toEqual([fileButton("Clientes")]);
    expect(analysis("Clientes")).toBeInTheDocument();
  });

  it("Counts of a file row: loaded, discarded and pending with the thousands separator", async () => {
    await renderLoaded(makeReport());
    const rows = fileRows();

    expect(
      Array.from(rows[2]!.children)
        .slice(1, 4)
        .map((cell) => cell.textContent),
    ).toEqual(["8.216", "43", "54"]);
    expect(
      Array.from(rows[1]!.children)
        .slice(1, 4)
        .map((cell) => cell.textContent),
    ).toEqual(["15.329", "30", "0"]);
  });

  it("Choosing a file: Títulos becomes the only current file and the analysis shows titulos.csv", async () => {
    await renderLoaded(makeReport());
    const user = userEvent.setup();
    const path = window.location.pathname;

    await chooseFile(user, "Títulos");

    expect(currentFileButtons()).toEqual([fileButton("Títulos")]);
    expect(fileButton("Clientes")).not.toHaveAttribute("aria-current", "true");
    expect(
      within(analysis("Títulos")).getByText("titulos.csv"),
    ).toBeInTheDocument();
    expect(queryAnalysis("Clientes")).toBeNull();
    expect(window.location.pathname).toBe(path);
  });

  it("Unknown file name: it is named by the file name, once", async () => {
    await renderLoaded(makeReport([makeUnknownFile()]));
    const row = fileRows()[0]!;

    expect(row.children[0]).toHaveTextContent(line("novos-clientes.csv"));
    expect(
      within(filesTable()).getAllByText("novos-clientes.csv"),
    ).toHaveLength(1);
    expect(fileButton("novos-clientes.csv")).toBeInTheDocument();
    expect(analysis("novos-clientes.csv")).toBeInTheDocument();
    // The title names the file; the panel does not repeat it.
    expect(
      analysis("novos-clientes.csv").textContent?.split("novos-clientes.csv"),
    ).toHaveLength(2);
  });

  it("Row headers: each file row has one row header holding its button, and the counts stay cells", async () => {
    await renderLoaded(makeReport());

    for (const row of fileRows()) {
      const headers = within(row).getAllByRole("rowheader");
      expect(headers).toHaveLength(1);
      expect(within(headers[0]!).getByRole("button")).toBeInTheDocument();
      expect(within(row).getAllByRole("cell").length).toBeGreaterThanOrEqual(3);
    }
  });
});

describe("Analysis of the selected file", () => {
  it("Analysis of a file: the panel opens on Clientes with its file name and four numbers", async () => {
    await renderLoaded(makeReport());
    const panel = analysis("Clientes");

    expect(within(panel).getByText("Clientes - Comercial.xlsx")).toBeVisible();
    expect(stripValue(panel, "Lidas")).toBe("Lidas139");
    expect(stripValue(panel, "Carregadas")).toBe("Carregadas120");
    expect(stripValue(panel, "Descartadas")).toBe("Descartadas16");
    expect(stripValue(panel, "Pendentes")).toBe("Pendentes3");
  });

  it("Analysis of a file: Títulos shows titulos.csv and its four numbers", async () => {
    await renderLoaded(makeReport());
    await chooseFile(userEvent.setup(), "Títulos");
    const panel = analysis("Títulos");

    expect(within(panel).getByText("titulos.csv")).toBeVisible();
    expect(stripValue(panel, "Lidas")).toBe("Lidas8.313");
    expect(stripValue(panel, "Carregadas")).toBe("Carregadas8.216");
    expect(stripValue(panel, "Descartadas")).toBe("Descartadas43");
    expect(stripValue(panel, "Pendentes")).toBe("Pendentes54");
  });

  it("Corrections by type: the number of rows, label and count in a table, in the order received", async () => {
    await renderLoaded(makeReport());
    await chooseFile(userEvent.setup(), "Títulos");
    const corrections = block(analysis("Títulos"), "Correções por tipo");

    expect(
      within(corrections).getByText("364 linhas com correção"),
    ).toBeVisible();
    expect(
      within(corrections)
        .getAllByRole("columnheader")
        .map((header) => header.textContent),
    ).toEqual(["Tipo de correção", "Ocorrências"]);
    expect(correctionRows(analysis("Títulos"))).toEqual([
      ["Cliente identificado pelo nome", "300"],
      ["Status corrigido pela data de pagamento", "64"],
    ]);
  });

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
    const panel = analysis("Títulos");

    expect(correctionRows(panel)).toEqual([
      ["Status corrigido pela data de pagamento", "64"],
      ["Cliente identificado pelo nome", "300"],
    ]);
    const body = await openGroup(
      userEvent.setup(),
      panel,
      "Título sem cliente",
    );
    const records = recordRows(body);
    expect(records).toHaveLength(2);
    expect(records[0]?.button).toHaveAccessibleName("Linha 900 · 900001");
    expect(records[1]?.button).toHaveAccessibleName("Linha 415 · 894362");
  });

  it("says 1 linha com correção for one corrected row", async () => {
    await renderLoaded(
      makeReport([
        makeTitlesFile({
          correctedCount: 1,
          correctionsByType: [
            { correctionType: "customer_resolved_by_name", count: 1 },
          ],
        }),
      ]),
    );

    expect(
      within(block(analysis("Títulos"), "Correções por tipo")).getByText(
        "1 linha com correção",
      ),
    ).toBeVisible();
  });

  it("Problems by type sits below Correções por tipo", async () => {
    await renderLoaded(makeReport());
    const panel = analysis("Clientes");

    expect(
      isBefore(
        block(panel, "Correções por tipo"),
        block(panel, "Problemas por tipo"),
      ),
    ).toBe(true);
  });

  it("Problems grouped by type: label, outcome tag and count, in the order received", async () => {
    await renderLoaded(makeReport());
    await chooseFile(userEvent.setup(), "Títulos");
    const toggles = groupToggles(analysis("Títulos"));

    expect(toggles).toHaveLength(4);
    expect(toggles[0]).toHaveTextContent(
      line("Título sem cliente", "Pendente", "36"),
    );
    expect(toggles[1]).toHaveTextContent(
      line("Linha repetida", "Descartada", "37"),
    );
    expect(toggles[2]).toHaveTextContent(
      line("Lançamento de estorno conciliado", "Descartada", "6"),
    );
    expect(toggles[3]).toHaveTextContent(
      line("Título repetido com valores diferentes", "Pendente", "18"),
    );
  });

  // Design D18: the outcome is the exact word, with no fill, border or
  // rounded shape; its color is checked in the browser, not here.
  it("Outcomes are plain text with no pill around them", async () => {
    await renderLoaded(makeReport());
    const user = userEvent.setup();
    await chooseFile(user, "Títulos");
    const titles = analysis("Títulos");
    const outcomes = [
      within(groupToggle(titles, "Título sem cliente")).getByText("Pendente"),
      within(groupToggle(titles, "Linha repetida")).getByText("Descartada"),
    ];

    await chooseFile(user, "Clientes");
    outcomes.push(
      within(
        groupToggle(
          analysis("Clientes"),
          "Limite diferente do ERP (vale o ERP)",
        ),
      ).getByText("Vale o ERP", { selector: "span" }),
    );

    for (const outcome of outcomes) {
      expect(outcome.children).toHaveLength(0);
      expect(outcome.className).not.toMatch(
        /(^|\s)(border|bg-|rounded|px-|py-)/,
      );
    }
  });

  it("Each group is a disclosure button, closed at first and named by its label", async () => {
    await renderLoaded(makeReport());
    await chooseFile(userEvent.setup(), "Títulos");
    const toggle = groupToggle(analysis("Títulos"), "Título sem cliente");

    expect(toggle).toHaveAccessibleName(/^Título sem cliente/);
    for (const each of groupToggles(analysis("Títulos"))) {
      expect(each).toHaveAttribute("aria-expanded", "false");
      expect(each).toHaveAttribute("aria-controls");
    }
  });

  it("ERP divergence: Vale o ERP", async () => {
    await renderLoaded(makeReport());
    const panel = analysis("Clientes");

    expect(
      groupToggle(panel, "Limite diferente do ERP (vale o ERP)"),
    ).toHaveTextContent(
      line("Limite diferente do ERP (vale o ERP)", "Vale o ERP", "2"),
    );
    expect(correctionRows(panel)).toEqual([
      ["Limite diferente do ERP (vale o ERP)", "2"],
    ]);
  });

  it("Group opens to its first five records: a table with the line and the identifier, in the order received", async () => {
    await renderLoaded(makeReport());
    const user = userEvent.setup();
    await chooseFile(user, "Títulos");
    const panel = analysis("Títulos");
    const toggle = groupToggle(panel, "Título sem cliente");

    const body = await openGroup(user, panel, "Título sem cliente");

    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(
      within(within(body).getByRole("table"))
        .getAllByRole("columnheader")
        .map((header) => header.textContent),
    ).toEqual(["Linha de origem", "Identificador"]);
    const records = recordRows(body);
    for (const { row } of records) {
      const headers = within(row).getAllByRole("rowheader");
      expect(headers).toHaveLength(1);
      expect(within(headers[0]!).getByRole("button")).toBeInTheDocument();
    }
    expect(
      records.map(({ number, identifier }) => [number, identifier]),
    ).toEqual(
      titlesWithoutCustomer
        .slice(0, 5)
        .map(({ rowNumber, key }) => [String(rowNumber), key]),
    );
    expect(records[0]).toMatchObject({ number: "415", identifier: "894362" });
    expect(records[1]).toMatchObject({ number: "572", identifier: "894519" });
    expect(within(body).getByText("5 de 36 registros")).toBeVisible();
    expect(
      within(body).getByRole("button", { name: "Ver todos os registros" }),
    ).toBeVisible();
  });

  it("Each record is chosen as Linha N · key", async () => {
    await renderLoaded(makeReport());
    const user = userEvent.setup();
    await chooseFile(user, "Títulos");
    const body = await openGroup(
      user,
      analysis("Títulos"),
      "Título sem cliente",
    );

    const records = recordRows(body);
    expect(records[0]?.button).toHaveAccessibleName("Linha 415 · 894362");
    expect(records[1]?.button).toHaveAccessibleName("Linha 572 · 894519");
    expect(records[2]?.button).toHaveAccessibleName("Linha 600 · 895000");
  });

  it("Every record on demand: Ver todos os registros shows the 36 and Mostrar menos goes back to five", async () => {
    await renderLoaded(makeReport());
    const user = userEvent.setup();
    await chooseFile(user, "Títulos");
    const body = await openGroup(
      user,
      analysis("Títulos"),
      "Título sem cliente",
    );

    await user.click(
      within(body).getByRole("button", { name: "Ver todos os registros" }),
    );

    expect(recordRows(body)).toHaveLength(36);
    expect(within(body).getByText("36 de 36 registros")).toBeVisible();
    expect(
      within(body).queryByRole("button", { name: "Ver todos os registros" }),
    ).toBeNull();

    await user.click(
      within(body).getByRole("button", { name: "Mostrar menos" }),
    );

    expect(recordRows(body)).toHaveLength(5);
    expect(within(body).getByText("5 de 36 registros")).toBeVisible();
    expect(
      within(body).queryByRole("button", { name: "Mostrar menos" }),
    ).toBeNull();
  });

  it("Small group: 3 records, 3 de 3 registros and no Ver todos os registros", async () => {
    await renderLoaded(makeReport());
    const body = await openGroup(
      userEvent.setup(),
      analysis("Clientes"),
      "Prospect que não existe no ERP",
    );

    expect(recordRows(body).map(({ number }) => number)).toEqual([
      "8",
      "55",
      "129",
    ]);
    expect(within(body).getByText("3 de 3 registros")).toBeVisible();
    expect(
      within(body).queryByRole("button", { name: "Ver todos os registros" }),
    ).toBeNull();
  });

  it("a group of exactly five records offers no Ver todos os registros", async () => {
    await renderLoaded(
      makeReport([
        makeTitlesFile({
          issueGroups: [
            makeGroup({
              count: 5,
              issues: makeIssues(5, 100, (index) => `K${index}`, 500),
            }),
          ],
        }),
      ]),
    );
    const body = await openGroup(
      userEvent.setup(),
      analysis("Títulos"),
      "Título sem cliente",
    );

    expect(recordRows(body)).toHaveLength(5);
    expect(within(body).getByText("5 de 5 registros")).toBeVisible();
    expect(
      within(body).queryByRole("button", { name: "Ver todos os registros" }),
    ).toBeNull();
  });

  it("Record without key: the identifier is — and it is chosen as Linha 15360", async () => {
    await renderLoaded(makeReport());
    const user = userEvent.setup();
    await chooseFile(user, "Pedidos");
    const body = await openGroup(
      user,
      analysis("Pedidos"),
      "Linha vazia ou de total",
    );

    const [first] = recordRows(body);
    expect(first?.number).toBe("15360");
    expect(first?.identifier).toBe("—");
    expect(first?.button).toHaveAccessibleName("Linha 15360");
    expect(within(body).getByText("5 de 30 registros")).toBeVisible();
  });

  it("Changing file closes the groups: Pedidos and then Títulos again", async () => {
    await renderLoaded(makeReport());
    const user = userEvent.setup();
    await chooseFile(user, "Títulos");
    await openGroup(user, analysis("Títulos"), "Título sem cliente");
    expect(
      groupToggle(analysis("Títulos"), "Título sem cliente"),
    ).toHaveAttribute("aria-expanded", "true");

    await chooseFile(user, "Pedidos");
    await chooseFile(user, "Títulos");

    for (const toggle of groupToggles(analysis("Títulos"))) {
      expect(toggle).toHaveAttribute("aria-expanded", "false");
    }
  });

  it("Changing file also forgets Ver todos os registros", async () => {
    await renderLoaded(makeReport());
    const user = userEvent.setup();
    await chooseFile(user, "Títulos");
    const body = await openGroup(
      user,
      analysis("Títulos"),
      "Título sem cliente",
    );
    await user.click(
      within(body).getByRole("button", { name: "Ver todos os registros" }),
    );
    expect(recordRows(body)).toHaveLength(36);

    await chooseFile(user, "Pedidos");
    await chooseFile(user, "Títulos");
    const reopened = await openGroup(
      user,
      analysis("Títulos"),
      "Título sem cliente",
    );

    expect(recordRows(reopened)).toHaveLength(5);
    expect(within(reopened).getByText("5 de 36 registros")).toBeVisible();
  });

  it("opening a group leaves the other groups closed", async () => {
    await renderLoaded(makeReport());
    const user = userEvent.setup();
    await chooseFile(user, "Títulos");
    await openGroup(user, analysis("Títulos"), "Título sem cliente");

    expect(groupToggle(analysis("Títulos"), "Linha repetida")).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  it("closes an open group when its button is chosen again", async () => {
    await renderLoaded(makeReport());
    const user = userEvent.setup();
    await chooseFile(user, "Títulos");
    await openGroup(user, analysis("Títulos"), "Título sem cliente");

    await user.click(groupToggle(analysis("Títulos"), "Título sem cliente"));

    expect(
      groupToggle(analysis("Títulos"), "Título sem cliente"),
    ).toHaveAttribute("aria-expanded", "false");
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
              issues: makeIssues(5, 700, (index) => `N${index}`, 700),
            }),
          ],
        }),
      ]),
    );
    const panel = analysis("Títulos");
    const toggle = groupToggle(panel, "new_reason_code");

    expect(toggle).toHaveTextContent(line("new_reason_code", "5"));
    for (const tag of tags) {
      expect(toggle).not.toHaveTextContent(tag);
    }
    expect(correctionRows(panel)).toEqual([["new_correction", "4"]]);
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
    const panel = analysis("Títulos");

    expect(
      within(block(panel, "Correções por tipo")).getByText(
        "Nenhuma linha com correção",
      ),
    ).toBeVisible();
    expect(
      within(block(panel, "Correções por tipo")).getByText("Nenhuma correção"),
    ).toBeVisible();
    expect(
      within(block(panel, "Problemas por tipo")).getByText(
        "Nenhum problema registrado",
      ),
    ).toBeVisible();
    expect(groupToggles(panel)).toHaveLength(0);
  });
});

describe("Report states", () => {
  it("Loading: announced as a status, with neither the overview nor the files", () => {
    pending();
    renderScreen();

    expectHeading();
    expect(screen.getByRole("status")).toHaveTextContent(
      "Carregando a carga do histórico…",
    );
    expectNoReport();
    expect(screen.queryByText(/^Última carga/)).toBeNull();
  });

  it("No run recorded", async () => {
    stubReport(emptyReport);
    renderScreen();

    expect(await screen.findByText(noRun)).toBeInTheDocument();
    expect(screen.getByText(noRunNote)).toBeInTheDocument();
    expectHeading();
    expectNoReport();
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
    expectNoReport();
    expect(attempts).toBe(1);

    await userEvent.setup().click(retryButton()!);

    expect(await findOverview()).toBeInTheDocument();
    expect(filesTable()).toBeInTheDocument();
    expect(fileButtons()).toHaveLength(3);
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
  ])("%s: shows the failure and no file", async (_, body) => {
    stubReport(body);
    renderScreen();

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(failureTitle);
    expect(retryButton()).toBeInTheDocument();
    // The good file beside the bad one is not shown either.
    expectNoReport();
    expect(screen.queryByText(/^Última carga/)).toBeNull();
  });

  it("Session ended: reports it to the application and shows no file", async () => {
    stubReport({ status: 401 }, 401);
    const { onUnauthorized } = renderScreen();

    await vi.waitFor(() => expect(onUnauthorized).toHaveBeenCalledTimes(1));
    expectNoReport();
  });

  it("Role changed during the session: no access and no file", async () => {
    stubReport({ status: 403 }, 403);
    const { onUnauthorized } = renderScreen();

    expect(await screen.findByText(noAccess)).toBeInTheDocument();
    expectHeading();
    expectNoReport();
    expect(screen.queryByText(failureTitle)).toBeNull();
    expect(retryButton()).toBeNull();
    await vi.waitFor(() => expect(onUnauthorized).toHaveBeenCalledTimes(1));
  });
});
