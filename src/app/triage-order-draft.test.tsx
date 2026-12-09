import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { triageResult } from "@/features/document-triage/__tests__/fixtures";
import {
  openablePendingLines,
  openableProposal,
} from "@/features/document-triage/__tests__/order-fixtures";
import { buildDraft } from "@/features/orders/__tests__/fixtures";
import { env } from "@/shared/lib/env/env";
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";

import { ConnectionTransitionProvider } from "./connection-transition";
import { routes } from "./router";
import {
  buildUser,
  handleIdentity,
  problem,
  renderAt,
} from "./testing/router-harness";

// The builder shows the pending lines only when it is reached from the review,
// with the navigation state validated by the triage feature (design D4).

const apiUrl = (path: string) => new URL(path, env.VITE_API_URL).toString();
const ORDER_ID = "40000000-0000-4000-8000-000000000001";
const BUILDER = `/pedidos/${ORDER_ID}/editar`;
const SECTION = "Itens do PDF para incluir";

function handleBuilderApi() {
  server.use(
    http.get(apiUrl("api/v1/sync/status"), () => problem(500)),
    http.get(apiUrl("api/v1/products"), () =>
      HttpResponse.json({ products: [] }),
    ),
    http.get(apiUrl(`api/v1/orders/${ORDER_ID}`), () =>
      HttpResponse.json(buildDraft(ORDER_ID, [])),
    ),
  );
}

function renderBuilder(state?: unknown) {
  const router = createMemoryRouter(routes, {
    initialEntries: [{ pathname: BUILDER, state }],
  });

  render(
    <QueryClientProvider client={createQueryClient()}>
      <ConnectionTransitionProvider>
        <RouterProvider router={router} />
      </ConnectionTransitionProvider>
    </QueryClientProvider>,
  );

  return router;
}

const section = () => screen.findByRole("region", { name: SECTION });
const queryNoSection = () =>
  screen.queryByRole("region", { name: SECTION }) ??
  screen.queryByText(SECTION);

async function builderLoaded() {
  // The builder shows the draft total once it has loaded the draft.
  await screen.findByText(/Sample Customer|Rascunho|Total/i);
}

describe("pending lines in the order builder", () => {
  it("shows the lines left out when the builder is reached from the review", async () => {
    handleIdentity(() => HttpResponse.json(buildUser("SELLER")));
    handleBuilderApi();

    renderBuilder({ pendingLines: openablePendingLines });

    const pending = await section();

    expect(pending).toHaveTextContent("Linha 2");
    expect(pending).toHaveTextContent("30 metros cabo flexível 2,5mm");
    expect(pending).toHaveTextContent("30 metros");
    expect(pending).toHaveTextContent("Unidade diferente");
  });

  it("shows nothing when the builder is opened directly", async () => {
    handleIdentity(() => HttpResponse.json(buildUser("SELLER")));
    handleBuilderApi();

    renderBuilder();
    await builderLoaded();

    expect(queryNoSection()).toBeNull();
  });

  it("shows nothing when no line was left out", async () => {
    handleIdentity(() => HttpResponse.json(buildUser("SELLER")));
    handleBuilderApi();

    renderBuilder({ pendingLines: [] });
    await builderLoaded();

    expect(queryNoSection()).toBeNull();
  });

  it.each([
    ["a state that is not an object", "oops"],
    [
      "a status outside the list",
      { pendingLines: [{ ...openablePendingLines[0], status: "linked" }] },
    ],
    ["lines that are not an array", { pendingLines: "Linha 2" }],
  ])("ignores %s and still shows the builder", async (_, state) => {
    handleIdentity(() => HttpResponse.json(buildUser("SELLER")));
    handleBuilderApi();

    renderBuilder(state);
    await builderLoaded();

    expect(queryNoSection()).toBeNull();
  });

  it("drops the state from the history entry, so a reload does not bring it back", async () => {
    handleIdentity(() => HttpResponse.json(buildUser("SELLER")));
    handleBuilderApi();

    const router = renderBuilder({ pendingLines: openablePendingLines });
    await section();

    await waitFor(() => expect(router.state.location.state).toBeNull());
    expect(router.state.location.pathname).toBe(BUILDER);
    // The visit still shows what it received.
    expect(screen.getByRole("region", { name: SECTION })).toBeInTheDocument();
  });

  it("sends and saves nothing because of the pending lines", async () => {
    handleIdentity(() => HttpResponse.json(buildUser("SELLER")));
    handleBuilderApi();
    const writes: string[] = [];
    server.events.on("request:start", ({ request }) => {
      if (request.method !== "GET")
        writes.push(`${request.method} ${request.url}`);
    });

    renderBuilder({ pendingLines: openablePendingLines });
    await section();

    expect(writes).toEqual([]);
    server.events.removeAllListeners();
  });
});

describe("from the triage to the builder", () => {
  it("opens the draft in the builder with the lines left out", async () => {
    handleIdentity(() => HttpResponse.json(buildUser("SELLER")));
    handleBuilderApi();
    const customer = {
      ...triageResult.customer.match!,
      id: "00000000-0000-4000-8000-000000000001",
    };
    server.use(
      http.post(apiUrl("api/v1/triage"), () =>
        HttpResponse.json({
          ...triageResult,
          customer: { outcome: "confirmed", match: customer, options: [] },
          orderProposal: openableProposal,
        }),
      ),
      http.post(apiUrl("api/v1/orders"), () =>
        HttpResponse.json({ id: ORDER_ID }, { status: 201 }),
      ),
      http.put(apiUrl(`api/v1/orders/${ORDER_ID}/items`), () =>
        HttpResponse.json(buildDraft(ORDER_ID, [])),
      ),
    );
    const router = renderAt("/triagem");

    const user = userEvent.setup();
    const input = await waitFor(() => {
      const element =
        document.querySelector<HTMLInputElement>('input[type="file"]');
      expect(element).not.toBeNull();

      return element!;
    });
    await user.upload(
      input,
      new File(["%PDF-1.7 test"], "order.pdf", { type: "application/pdf" }),
    );
    await user.click(within(input.closest("form")!).getByRole("button"));
    await user.click(
      await screen.findByRole("button", { name: "Abrir na montagem" }),
    );

    await waitFor(() => expect(router.state.location.pathname).toBe(BUILDER), {
      timeout: 3000,
    });
    expect(await section()).toHaveTextContent("Linha 2");
  });
});
