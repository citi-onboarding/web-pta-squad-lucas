import {
  onlineManager,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
import { afterEach, describe, expect, it } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { server } from "@/shared/testing/msw/server";

import { ContractsPage } from "../components/contracts-page";
import { contracts } from "./fixtures";

const url = "http://localhost:3001/api/v1/contracts";
const serverReason =
  "O servidor não conseguiu responder corretamente. Tente novamente em instantes.";
const connectionReason =
  "Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.";

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const client = createApiClient({ baseUrl: "http://localhost:3001" });

  return render(
    <QueryClientProvider client={queryClient}>
      <ContractsPage client={client} onUnauthorized={() => undefined} />
    </QueryClientProvider>,
  );
}

function serve(body: unknown) {
  server.use(http.get(url, () => HttpResponse.json(body as never)));
}

function rowOf(number: string) {
  return screen.getByRole("row", { name: new RegExp(number) });
}

describe("contracts page", () => {
  afterEach(() => onlineManager.setOnline(true));

  describe("table", () => {
    it("shows the columns of a contract", async () => {
      serve(contracts);
      renderPage();

      const row = within(
        await screen.findByRole("row", { name: /CF-2025-014/ }),
      );

      expect(row.getByText("Construtora Maracatu Ltda")).toBeInTheDocument();
      expect(row.getByText("C0032")).toBeInTheDocument();
      expect(row.getByText("30/11/2026")).toBeInTheDocument();
      expect(row.getByText("30 dias")).toBeInTheDocument();
      expect(row.getByText("31/10/2026")).toBeInTheDocument();
      expect(row.getByText("Prazo de aviso vencido")).toBeInTheDocument();
    });

    it("has the six column headers", async () => {
      serve(contracts);
      renderPage();

      await screen.findByRole("table");

      for (const name of [
        "Cliente",
        "Contrato",
        "Fim da vigência",
        "Aviso prévio",
        "Data limite",
        "Situação",
      ]) {
        expect(screen.getByRole("columnheader", { name })).toBeInTheDocument();
      }
    });

    it("shows the badges only where they apply", async () => {
      serve(contracts);
      renderPage();
      await screen.findByRole("table");

      const surubim = within(rowOf("CF-2025-016"));
      expect(surubim.getByText("com aditivo")).toBeInTheDocument();
      expect(surubim.queryByText("renov. automática")).not.toBeInTheDocument();

      const palmares = within(rowOf("CF-2026-005"));
      expect(palmares.getByText("renov. automática")).toBeInTheDocument();
      expect(palmares.queryByText("com aditivo")).not.toBeInTheDocument();

      const maracatu = within(rowOf("CF-2025-014"));
      expect(maracatu.queryByText("com aditivo")).not.toBeInTheDocument();
      expect(maracatu.queryByText("renov. automática")).not.toBeInTheDocument();
    });

    it("shows both badges when both apply", async () => {
      serve([{ ...contracts[0], hasAmendment: true, autoRenew: true }]);
      renderPage();
      await screen.findByRole("table");

      const row = within(rowOf("CF-2025-011"));
      expect(row.getByText("com aditivo")).toBeInTheDocument();
      expect(row.getByText("renov. automática")).toBeInTheDocument();
    });

    it("shows the status text of each row", async () => {
      serve(contracts);
      renderPage();
      await screen.findByRole("table");

      expect(
        within(rowOf("CF-2025-011")).getByText("Vencido"),
      ).toBeInTheDocument();
      expect(
        within(rowOf("CF-2025-019")).getByText("Avisar até 24/11/2026"),
      ).toBeInTheDocument();
      expect(
        within(rowOf("CF-2026-005")).getByText("Em dia"),
      ).toBeInTheDocument();
    });

    it("keeps the order sent by the API", async () => {
      const reversed = [...contracts].reverse();
      serve(reversed);
      renderPage();
      await screen.findByRole("table");

      const body = screen.getAllByRole("row").slice(1);

      expect(
        body.map(
          (row) =>
            contracts.find((c) => row.textContent?.includes(c.number))?.id,
        ),
      ).toEqual(reversed.map(({ id }) => id));
    });
  });

  describe("subtitle", () => {
    it("explains the order and the notice deadline", async () => {
      serve(contracts);
      renderPage();

      expect(
        await screen.findByText(
          "Acompanhe a vigência dos contratos e os prazos de notificação.",
        ),
      ).toBeInTheDocument();
    });
  });

  describe("legend", () => {
    it("explains the four statuses with the list", async () => {
      serve(contracts);
      renderPage();
      await screen.findByRole("table");

      const disclosure = screen.getByText("Entenda as situações dos contratos");
      expect(disclosure.closest("details")).not.toHaveAttribute("open");
      await userEvent.setup().click(disclosure);
      expect(disclosure.closest("details")).toHaveAttribute("open");
      const legend = screen.getByRole("list", {
        name: "Legenda das situações",
      });

      const items = within(legend).getAllByRole("listitem");

      ["Em dia", "Avisar até", "Prazo de aviso vencido", "Vencido"].forEach(
        (text, index) => expect(items[index]).toHaveTextContent(text),
      );
      expect(items[0]).toHaveTextContent(/^Em dia/);
      expect(items[3]).toHaveTextContent(/^Vencido/);
      expect(within(legend).getAllByRole("listitem")).toHaveLength(4);
    });
  });

  describe("states", () => {
    it("shows loading and no table or legend while waiting", async () => {
      server.use(
        http.get(url, async () => {
          await delay("infinite");
          return HttpResponse.json([]);
        }),
      );
      renderPage();

      expect(await screen.findByRole("status")).toHaveTextContent(
        "Carregando contratos…",
      );
      expect(screen.queryByRole("table")).not.toBeInTheDocument();
      expect(
        screen.queryByRole("list", { name: "Legenda das situações" }),
      ).not.toBeInTheDocument();
    });

    it("shows the empty state without table or legend", async () => {
      serve([]);
      renderPage();

      expect(
        await screen.findByText("Nenhum contrato cadastrado."),
      ).toBeInTheDocument();
      expect(screen.queryByRole("table")).not.toBeInTheDocument();
      expect(
        screen.queryByRole("list", { name: "Legenda das situações" }),
      ).not.toBeInTheDocument();
    });

    it("explains a server error without table or legend", async () => {
      server.use(http.get(url, () => HttpResponse.json({}, { status: 500 })));
      renderPage();

      const alert = await screen.findByRole("alert");
      expect(alert).toHaveTextContent(
        "Não foi possível carregar os contratos.",
      );
      expect(alert).toHaveTextContent(serverReason);
      expect(screen.queryByRole("table")).not.toBeInTheDocument();
      expect(
        screen.queryByRole("list", { name: "Legenda das situações" }),
      ).not.toBeInTheDocument();
    });

    it("uses the shared failure reason for a rate limited request", async () => {
      server.use(http.get(url, () => HttpResponse.json({}, { status: 429 })));
      renderPage();

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Muitas tentativas em pouco tempo. Aguarde um minuto e tente novamente.",
      );
    });

    it("explains a connection failure", async () => {
      server.use(http.get(url, () => HttpResponse.error()));
      renderPage();

      const alert = await screen.findByRole("alert");
      expect(alert).toHaveTextContent(
        "Não foi possível carregar os contratos.",
      );
      expect(alert).toHaveTextContent(connectionReason);
    });

    it("explains the connection failure when the browser is offline", async () => {
      server.use(http.get(url, () => HttpResponse.error()));
      act(() => {
        window.dispatchEvent(new Event("offline"));
      });
      renderPage();

      expect(await screen.findByRole("alert")).toHaveTextContent(
        connectionReason,
      );
      expect(screen.queryByRole("status")).not.toBeInTheDocument();
    });

    it("treats an unexpected response shape as a server error", async () => {
      serve([{ ...contracts[0], status: { kind: "OTHER" } }]);
      renderPage();

      expect(await screen.findByRole("alert")).toHaveTextContent(serverReason);
      expect(screen.queryByRole("table")).not.toBeInTheDocument();
    });

    it("recovers when the user retries", async () => {
      server.use(http.get(url, () => HttpResponse.json({}, { status: 500 })));
      renderPage();
      await screen.findByRole("alert");

      serve(contracts);
      await userEvent
        .setup()
        .click(screen.getByRole("button", { name: "Tentar novamente" }));

      expect(await screen.findByRole("table")).toBeInTheDocument();
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });
  });
});

it("combines contract search and situation without changing the indicator totals", async () => {
  serve(contracts);
  renderPage();
  await screen.findByRole("table");
  const user = userEvent.setup();
  const search = screen.getByRole("searchbox");
  const status = screen.getByRole("combobox", { name: "Situação" });
  await user.type(search, "cf-2026-002");
  expect(screen.getByText("1 de 6 contratos")).toBeVisible();
  expect(rowOf("CF-2026-002")).toBeVisible();
  await user.selectOptions(status, "EXPIRED");
  expect(screen.getByText("Nenhum contrato encontrado.")).toBeVisible();
  expect(screen.getByText("Próximos avisos", { selector: "dt" })).toBeVisible();
});

function indicator(label: string) {
  const term = screen.getByText(label, { selector: "dt" });
  const group = term.parentElement as HTMLElement;
  return { group, value: within(group).getByRole("definition") };
}

function serveCounting(body: unknown) {
  const counter = { requests: 0 };
  server.use(
    http.get(url, () => {
      counter.requests += 1;
      return HttpResponse.json(body as never);
    }),
  );
  return counter;
}

function shownNumbers() {
  return screen
    .getAllByRole("row")
    .slice(1)
    .map(
      (row) =>
        within(row).getAllByRole("cell")[1].querySelector("span")?.textContent,
    );
}

describe("status indicators", () => {
  it("counts the contracts of each status", async () => {
    serve(contracts);
    renderPage();
    await screen.findByRole("table");

    expect(indicator("Contratos vencidos").value).toHaveTextContent("1");
    expect(indicator("Avisos vencidos").value).toHaveTextContent("1");
    expect(indicator("Próximos avisos").value).toHaveTextContent("2");
    expect(indicator("Em dia").value).toHaveTextContent("2");
  });

  it("counts two expired, one notify-by and three on-track contracts", async () => {
    serve([
      { ...contracts[0], id: "a" },
      { ...contracts[0], id: "b" },
      { ...contracts[2], id: "c" },
      { ...contracts[4], id: "d" },
      { ...contracts[4], id: "e" },
      { ...contracts[5], id: "f" },
    ]);
    renderPage();
    await screen.findByRole("table");

    expect(indicator("Contratos vencidos").value).toHaveTextContent("2");
    expect(indicator("Avisos vencidos").value).toHaveTextContent("0");
    expect(indicator("Próximos avisos").value).toHaveTextContent("1");
    expect(indicator("Em dia").value).toHaveTextContent("3");
  });

  it("keeps the counts while searching and filtering", async () => {
    serve(contracts);
    renderPage();
    await screen.findByRole("table");
    const user = userEvent.setup();

    await user.type(screen.getByRole("searchbox"), "sobral");
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Situação" }),
      "NOTIFY_BY",
    );

    expect(shownNumbers()).toEqual(["CF-2026-002"]);
    expect(indicator("Contratos vencidos").value).toHaveTextContent("1");
    expect(indicator("Avisos vencidos").value).toHaveTextContent("1");
    expect(indicator("Próximos avisos").value).toHaveTextContent("2");
    expect(indicator("Em dia").value).toHaveTextContent("2");
  });

  it("is not interactive: no focus and no hover style", async () => {
    serve(contracts);
    renderPage();
    await screen.findByRole("table");

    const { group } = indicator("Em dia");
    const all = [group, ...Array.from(group.querySelectorAll("*"))];

    for (const element of all) {
      expect(element).not.toHaveAttribute("tabindex");
      expect(element.className.toString()).not.toMatch(/hover:/);
    }
    expect(group.closest("a, button")).toBeNull();
    expect(
      group.parentElement?.querySelectorAll("a, button, [tabindex]"),
    ).toHaveLength(0);
  });

  it("is absent while loading", async () => {
    server.use(
      http.get(url, async () => {
        await delay("infinite");
        return HttpResponse.json([]);
      }),
    );
    renderPage();
    await screen.findByRole("status");

    expect(screen.queryByText("Contratos vencidos")).not.toBeInTheDocument();
    expect(screen.queryByText("Em dia")).not.toBeInTheDocument();
  });

  it("is absent after a failure", async () => {
    server.use(http.get(url, () => HttpResponse.json({}, { status: 500 })));
    renderPage();
    await screen.findByRole("alert");

    expect(screen.queryByText("Contratos vencidos")).not.toBeInTheDocument();
    expect(screen.queryByText("Próximos avisos")).not.toBeInTheDocument();
  });

  it("is absent with an empty list", async () => {
    serve([]);
    renderPage();
    await screen.findByText("Nenhum contrato cadastrado.");

    expect(screen.queryByText("Contratos vencidos")).not.toBeInTheDocument();
    expect(screen.queryByText("Avisos vencidos")).not.toBeInTheDocument();
  });
});

describe("section count", () => {
  it("says 1 contrato for a single contract", async () => {
    serve([contracts[0]]);
    renderPage();
    await screen.findByRole("table");

    expect(
      screen.getByRole("heading", { name: "Contratos de fornecimento" }),
    ).toBeInTheDocument();
    expect(screen.getByText("1 contrato")).toBeInTheDocument();
  });

  it("says N contratos for the whole list", async () => {
    serve(contracts);
    renderPage();
    await screen.findByRole("table");

    expect(screen.getByText("6 contratos")).toBeInTheDocument();
  });

  it("says N de M contratos while a filter hides rows", async () => {
    serve(contracts);
    renderPage();
    await screen.findByRole("table");

    await userEvent
      .setup()
      .selectOptions(
        screen.getByRole("combobox", { name: "Situação" }),
        "ON_TRACK",
      );

    expect(screen.getByText("2 de 6 contratos")).toBeInTheDocument();
  });
});

describe("search and filter", () => {
  it("finds a contract by number in another letter case without a request", async () => {
    const counter = serveCounting(contracts);
    renderPage();
    await screen.findByRole("table");
    const before = counter.requests;

    await userEvent.setup().type(screen.getByRole("searchbox"), "cf-2025-014");

    expect(shownNumbers()).toEqual(["CF-2025-014"]);
    expect(counter.requests).toBe(before);
  });

  it("finds the contracts of a customer code", async () => {
    serve([
      contracts[0],
      contracts[1],
      { ...contracts[5], id: "ctr-7", number: "CF-2026-020" },
      {
        ...contracts[4],
        id: "ctr-8",
        number: "CF-2026-021",
        customer: contracts[1].customer,
      },
    ]);
    renderPage();
    await screen.findByRole("table");

    await userEvent.setup().type(screen.getByRole("searchbox"), "C0032");

    expect(shownNumbers()).toEqual(["CF-2025-014", "CF-2026-021"]);
  });

  it("finds contracts by customer name in another letter case", async () => {
    serve(contracts);
    renderPage();
    await screen.findByRole("table");

    await userEvent.setup().type(screen.getByRole("searchbox"), "  CONSTRU ");

    expect(shownNumbers()).toEqual([
      "CF-2025-014",
      "CF-2025-019",
      "CF-2026-002",
    ]);
  });

  it.each([
    ["EXPIRED", ["CF-2025-011"]],
    ["NOTICE_OVERDUE", ["CF-2025-014"]],
    ["NOTIFY_BY", ["CF-2025-019", "CF-2026-002"]],
    ["ON_TRACK", ["CF-2026-005", "CF-2025-016"]],
  ])(
    "filters by the status %s keeping the API order",
    async (kind, numbers) => {
      serve(contracts);
      renderPage();
      await screen.findByRole("table");

      await userEvent
        .setup()
        .selectOptions(
          screen.getByRole("combobox", { name: "Situação" }),
          kind,
        );

      expect(shownNumbers()).toEqual(numbers);
    },
  );

  it("offers the filter by its words, including the deadline status", async () => {
    serve(contracts);
    renderPage();
    await screen.findByRole("table");

    const options = within(
      screen.getByRole("combobox", { name: "Situação" }),
    ).getAllByRole("option");

    expect(options.map((option) => option.textContent)).toEqual([
      "Todas as situações",
      "Vencido",
      "Prazo de aviso vencido",
      "Avisar até a data limite",
      "Em dia",
    ]);
    await userEvent
      .setup()
      .selectOptions(
        screen.getByRole("combobox", { name: "Situação" }),
        "Avisar até a data limite",
      );
    expect(shownNumbers()).toEqual(["CF-2025-019", "CF-2026-002"]);
  });

  it("applies the search and the filter together", async () => {
    serve(contracts);
    renderPage();
    await screen.findByRole("table");
    const user = userEvent.setup();

    await user.selectOptions(
      screen.getByRole("combobox", { name: "Situação" }),
      "NOTIFY_BY",
    );
    await user.type(screen.getByRole("searchbox"), "Ipojuca");

    expect(shownNumbers()).toEqual(["CF-2025-019"]);
    expect(screen.getByText("1 de 6 contratos")).toBeInTheDocument();
  });

  it("announces when nothing is found and makes no request", async () => {
    const counter = serveCounting(contracts);
    renderPage();
    await screen.findByRole("table");
    const before = counter.requests;

    await userEvent.setup().type(screen.getByRole("searchbox"), "zzzz");

    expect(screen.getByRole("status")).toHaveTextContent(
      "Nenhum contrato encontrado.",
    );
    expect(screen.queryAllByRole("row")).toHaveLength(1);
    expect(counter.requests).toBe(before);
  });
});

describe("legend details", () => {
  it("shows the deadline formula and the order line when opened", async () => {
    serve(contracts);
    renderPage();
    await screen.findByRole("table");

    await userEvent
      .setup()
      .click(screen.getByText("Entenda as situações dos contratos"));

    expect(
      screen.getByText(
        "Data limite = fim da vigência − aviso prévio. Os contratos são ordenados pela data limite de aviso mais próxima.",
      ),
    ).toBeVisible();
  });

  it("is a native disclosure that Tab reaches", async () => {
    serve(contracts);
    renderPage();
    await screen.findByRole("table");
    const summary = screen.getByText("Entenda as situações dos contratos");

    // Enter and Space on a focused summary are the browser's own behavior.
    for (
      let turn = 0;
      turn < 12 && document.activeElement !== summary;
      turn++
    ) {
      await userEvent.setup().tab();
    }

    expect(summary).toHaveFocus();
    expect(summary.tagName).toBe("SUMMARY");
    expect(summary.parentElement?.tagName).toBe("DETAILS");
    expect(summary.parentElement).not.toHaveAttribute("open");
  });

  it("explains each status with its meaning", async () => {
    serve(contracts);
    renderPage();
    await screen.findByRole("table");
    await userEvent
      .setup()
      .click(screen.getByText("Entenda as situações dos contratos"));

    const items = within(
      screen.getByRole("list", { name: "Legenda das situações" }),
    ).getAllByRole("listitem");

    expect(items[0]).toHaveTextContent(
      "Em dia: mais de 30 dias para a data limite de aviso.",
    );
    expect(items[1]).toHaveTextContent(
      "Avisar até [data]: 30 dias ou menos para a data limite de aviso.",
    );
    expect(items[2]).toHaveTextContent(
      "Prazo de aviso vencido: a data limite de aviso passou e a vigência ainda não terminou.",
    );
    expect(items[3]).toHaveTextContent("Vencido: a vigência terminou.");
  });

  it.each([
    [
      "loading",
      () =>
        http.get(url, async () => {
          await delay("infinite");
          return HttpResponse.json([]);
        }),
    ],
    [
      "a failure",
      () => http.get(url, () => HttpResponse.json({}, { status: 500 })),
    ],
    ["an empty list", () => http.get(url, () => HttpResponse.json([]))],
  ])("has no disclosure during %s", async (name, handler) => {
    server.use(handler());
    renderPage();

    if (name === "loading") await screen.findByRole("status");
    else if (name === "a failure") await screen.findByRole("alert");
    else await screen.findByText("Nenhum contrato cadastrado.");

    expect(
      screen.queryByText("Entenda as situações dos contratos"),
    ).not.toBeInTheDocument();
  });
});

describe("order while filtering", () => {
  it("keeps A and C in the API order when B is hidden", async () => {
    const a = { ...contracts[4], id: "a", number: "CF-A" };
    const b = { ...contracts[0], id: "b", number: "CF-B" };
    const c = { ...contracts[5], id: "c", number: "CF-C" };
    serve([c, b, a]);
    renderPage();
    await screen.findByRole("table");

    await userEvent
      .setup()
      .selectOptions(
        screen.getByRole("combobox", { name: "Situação" }),
        "ON_TRACK",
      );

    expect(shownNumbers()).toEqual(["CF-C", "CF-A"]);
  });
});
