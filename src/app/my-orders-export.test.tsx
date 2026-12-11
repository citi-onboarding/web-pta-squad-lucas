// Change s3-12-web-csv-export: the "Exportar Excel" link of "Meus pedidos" on
// /pedidos. Real routes with a simulated API. Orders and customers are invented.
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import {
  atacado,
  draftOrder,
  manyOrders,
  mercadoSol,
  patricia,
  sentOrder,
} from "@/features/orders/__tests__/tracked-order-fixtures";
import type { TrackedSummary } from "@/features/orders/__tests__/tracked-order-fixtures";
import {
  problem,
  trackedOrdersApi,
} from "@/features/orders/__tests__/tracked-order-handlers";
import { env } from "@/shared/lib/env/env";
import { server } from "@/shared/testing/msw/server";
import { apiUrl } from "@/shared/testing/test-api-client";

import { buildUser, handleIdentity, renderAt } from "./testing/router-harness";

const linkName = "Exportar Excel";
const exportUrl = apiUrl("api/v1/orders/mine/export");
const orders = [draftOrder, sentOrder];

// Plays the server's part and records every request of the list. `before`
// answers in place of the simulated API, or lets the request through.
function simulateOrders(
  list: TrackedSummary[] = orders,
  before?: () => Response | Promise<Response> | undefined,
) {
  const api = trackedOrdersApi({ orders: list });

  if (before) {
    server.use(
      http.get(apiUrl("api/v1/orders/mine"), () => before()),
      ...api.handlers,
    );
  } else {
    server.use(...api.handlers);
  }

  return api.requests;
}

function openOrders(path = "/pedidos", role = "SELLER") {
  handleIdentity(() => HttpResponse.json(buildUser(role)));
  renderAt(path);
}

const link = () => screen.getByRole("link", { name: linkName });
const queryLink = () => screen.queryByRole("link", { name: linkName });
const select = (name: "Cliente" | "Status") =>
  screen.getByRole("combobox", { name });
const exportParams = () =>
  Object.fromEntries(new URL(link().getAttribute("href")!).searchParams);

async function choose(name: "Cliente" | "Status", option: string) {
  await userEvent.setup().selectOptions(select(name), option);
}

// The link is checked once the list shows the rows it should, so it cannot
// pass by describing an earlier list.
async function expectLinkAfter(order: TrackedSummary, href: string) {
  await waitFor(() =>
    expect(
      screen
        .getAllByRole("link")
        .some((row) => row.getAttribute("href") === `/pedidos/${order.id}`),
    ).toBe(true),
  );
  await waitFor(() => expect(link()).toHaveAttribute("href", href));
}

describe("order list Excel export link", () => {
  it("exports every order without filters", async () => {
    simulateOrders();
    openOrders();

    await expectLinkAfter(draftOrder, exportUrl);
    expect(exportParams()).toEqual({});
  });

  const band = () =>
    screen
      .getByRole("heading", { name: "Pedidos" })
      .closest<HTMLElement>(".bg-surface-institutional")!;

  it("sits in the header of the list, after the count and before the filters", async () => {
    simulateOrders();
    openOrders();
    await expectLinkAfter(draftOrder, exportUrl);

    const count = within(band()).getByText("2 pedidos");

    expect(band()).toContainElement(link());
    expect(count.compareDocumentPosition(link())).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(link().compareDocumentPosition(select("Cliente"))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });

  it("stays in the header while more pages hide the count", async () => {
    const many = manyOrders(25);
    simulateOrders(many);
    openOrders();
    await expectLinkAfter(many[0]!, exportUrl);

    expect(band()).toContainElement(link());
  });

  it.each(["SELLER", "MANAGER", "FINANCE"])(
    "offers the link to a %s, who sees the list",
    async (role) => {
      simulateOrders();
      openOrders("/pedidos", role);

      await expectLinkAfter(draftOrder, exportUrl);
    },
  );

  it("exports the customer and the status that are selected", async () => {
    const requests = simulateOrders();
    openOrders();
    await expectLinkAfter(draftOrder, exportUrl);

    await choose("Cliente", atacado.name);
    await choose("Status", "Enviado ao ERP");
    await expectLinkAfter(
      sentOrder,
      `${exportUrl}?customerId=${atacado.id}&status=SENT_TO_ERP`,
    );

    // The same values the list asked for, with nothing else but the cursor.
    const listParams = Object.fromEntries(
      [...requests.at(-1)!.searchParams].filter(([key]) => key !== "cursor"),
    );
    expect(exportParams()).toEqual(listParams);
    expect(requests.at(-1)!.pathname).toBe("/api/v1/orders/mine");
  });

  it("follows each change of filter and drops them when they are cleared", async () => {
    simulateOrders();
    openOrders();
    await expectLinkAfter(draftOrder, exportUrl);

    await choose("Status", "Rascunho");
    await expectLinkAfter(draftOrder, `${exportUrl}?status=DRAFT`);

    await choose("Cliente", mercadoSol.name);
    await expectLinkAfter(
      draftOrder,
      `${exportUrl}?customerId=${mercadoSol.id}&status=DRAFT`,
    );

    await choose("Status", "Todos os status");
    await expectLinkAfter(
      draftOrder,
      `${exportUrl}?customerId=${mercadoSol.id}`,
    );

    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Limpar filtros" }));
    await expectLinkAfter(draftOrder, exportUrl);
  });

  it("takes the filters of the address of the screen", async () => {
    simulateOrders();
    openOrders(`/pedidos?customerId=${mercadoSol.id}&status=DRAFT`);

    await expectLinkAfter(
      draftOrder,
      `${exportUrl}?customerId=${mercadoSol.id}&status=DRAFT`,
    );
  });

  it.each(["MANAGER", "FINANCE"])(
    "exports the seller that a %s selected, as the list asks for it",
    async (role) => {
      const requests = simulateOrders();
      openOrders(`/pedidos?sellerId=${patricia.id}`, role);

      await expectLinkAfter(sentOrder, `${exportUrl}?sellerId=${patricia.id}`);

      const listParams = Object.fromEntries(
        [...requests.at(-1)!.searchParams].filter(([key]) => key !== "cursor"),
      );
      expect(exportParams()).toEqual(listParams);
    },
  );

  it("leaves out an address value that is not valid, as the list does", async () => {
    const requests = simulateOrders();
    openOrders("/pedidos?customerId=not-a-uuid&status=BOGUS");

    await expectLinkAfter(draftOrder, exportUrl);
    expect(requests.every((url) => url.search === "")).toBe(true);
  });

  it("stays the same, with no cursor, after more orders are loaded", async () => {
    simulateOrders(manyOrders(25));
    openOrders();
    await screen.findByRole("button", { name: "Carregar mais" });
    const before = link().getAttribute("href");

    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Carregar mais" }));
    expect(await screen.findByText(/Mostrando 25 pedidos/)).toBeInTheDocument();

    expect(link().getAttribute("href")).toBe(before);
    expect(before).toBe(exportUrl);
    expect(exportParams()).not.toHaveProperty("cursor");
  });

  it("takes the address of the API from the environment", async () => {
    simulateOrders();
    openOrders();

    await expectLinkAfter(draftOrder, exportUrl);

    expect(new URL(link().getAttribute("href")!).origin).toBe(
      new URL(env.VITE_API_URL).origin,
    );
  });

  it("is a download link that the keyboard reaches", async () => {
    simulateOrders();
    openOrders();
    await expectLinkAfter(draftOrder, exportUrl);
    const user = userEvent.setup();

    expect(link()).toHaveAttribute("download");
    for (let presses = 0; presses < 30 && document.activeElement !== link();) {
      await user.tab();
      presses += 1;
    }

    expect(link()).toHaveFocus();
  });

  it("is not offered while the first page is loading", async () => {
    let release = () => {};
    const answered = new Promise<void>((resolve) => {
      release = resolve;
    });
    simulateOrders(orders, async () => {
      await answered;

      return HttpResponse.json({ orders: [], nextCursor: null });
    });
    openOrders();

    expect(await screen.findByText("Carregando pedidos…")).toBeInTheDocument();
    expect(queryLink()).toBeNull();
    release();
  });

  it("is not offered after the first page failed", async () => {
    simulateOrders(orders, () => problem(400));
    openOrders();

    expect(
      await screen.findByText("Não foi possível carregar os pedidos."),
    ).toBeInTheDocument();
    expect(queryLink()).toBeNull();
  });

  it("is not offered once the session is refused", async () => {
    simulateOrders(orders, () => problem(403));
    openOrders();

    expect(
      await screen.findByText("Você não tem acesso a esta página"),
    ).toBeInTheDocument();
    expect(queryLink()).toBeNull();
  });

  it("is not offered before the first order exists", async () => {
    simulateOrders([]);
    openOrders();

    expect(
      await screen.findByText("Você ainda não criou nenhum pedido."),
    ).toBeInTheDocument();
    expect(queryLink()).toBeNull();
  });

  it("is not offered when no order matches the filters", async () => {
    simulateOrders([draftOrder]);
    openOrders("/pedidos?status=REJECTED");

    expect(
      await screen.findByText("Nenhum pedido encontrado com esses filtros."),
    ).toBeInTheDocument();
    expect(queryLink()).toBeNull();
  });
});
