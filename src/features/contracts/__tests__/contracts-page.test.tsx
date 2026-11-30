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
          "Ordenados pela data limite de aviso mais próxima. Data limite = fim da vigência − aviso prévio.",
        ),
      ).toBeInTheDocument();
    });
  });

  describe("legend", () => {
    it("explains the four statuses with the list", async () => {
      serve(contracts);
      renderPage();
      await screen.findByRole("table");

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
