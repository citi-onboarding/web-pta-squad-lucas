import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";

import {
  buildDraft,
  buildItem,
  bulkProducts,
  catalog,
  customerId,
  detergent,
  firstDraft,
  portfolio,
  replaceItems,
  secondDraft,
  soap,
  sponge,
  summarize,
  withCredit,
} from "@/features/orders/__tests__/fixtures";
import { snapshot } from "@/features/orders/__tests__/send-fixtures";
import { env } from "@/shared/lib/env/env";
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";

import {
  buildUser,
  handleIdentity,
  problem,
  renderAt,
} from "./testing/router-harness";

const apiUrl = (path: string) => new URL(path, env.VITE_API_URL).toString();
const ordersUrl = apiUrl("api/v1/orders");
const entryPath = `/pedidos/novo?clienteId=${customerId}`;
const editorPath = (id: string) => `/pedidos/${id}/editar`;

// Draft labels have no specified wording, so each one is found by its total.
const firstTotal = /R\$\s*15,00/;
const secondTotal = /R\$\s*63,00/;
const createName = /(nov[oa]|criar).*(rascunho|pedido)/i;
const retryName = /tentar novamente/i;

type Draft = typeof firstDraft;
type CreateBody = { draftId: string; customerId: string };

// In-memory stand-in for the order endpoints of the provisional contract.
function handleOrders() {
  const drafts = new Map<string, Draft>(
    [firstDraft, secondDraft].map((draft) => [draft.id, draft]),
  );
  const api = {
    drafts,
    listQueries: [] as string[],
    creations: [] as CreateBody[],
    replacements: [] as unknown[],
    detailRequests: [] as string[],
    productQueries: [] as string[],
    // Each replacement consumes one gate and answers only after it settles.
    saveGates: [] as Promise<void>[],
    savesInFlight: 0,
    maxSavesInFlight: 0,
    creditAfterSave: undefined as number | undefined,
    creationStatuses: [] as number[],
    // Pending creation requests answer only after this settles.
    creationGate: Promise.resolve(),
    loseNextCreationResponse: false,
    failSave: false,
    // Per-test copy, so a test can remove portfolio access.
    portfolioCustomerIds: [...portfolio.customerIds],
    // Orders that left DRAFT; reading them answers 409.
    notEditableIds: new Set<string>(),
    // Drafts the API answers with no assigned seller.
    unassignedIds: new Set<string>(),
    createsUnassigned: false,
    // Products the API reports as inactive on saved draft lines.
    inactiveProductIds: new Set<string>(),
    // Item saves answer 400 because a product is missing or inactive.
    rejectInvalidProduct: false,
  };
  const answerDraft = (draft: Draft) =>
    HttpResponse.json({
      ...draft,
      ...(api.unassignedIds.has(draft.id) ? { sellerId: null } : {}),
      items: draft.items.map((item) =>
        api.inactiveProductIds.has(item.productId)
          ? { ...item, product: { ...item.product, active: false } }
          : item,
      ),
    });

  server.use(
    http.get(apiUrl("api/v1/sync/status"), () => problem(500)),
    http.get(apiUrl("api/v1/products"), ({ request }) => {
      const query = new URL(request.url).searchParams.get("q") ?? "";
      api.productQueries.push(query);
      const term = query.toLowerCase();

      return HttpResponse.json({
        products: term
          ? catalog
              .filter(({ erpId, description }) =>
                `${erpId} ${description}`.toLowerCase().includes(term),
              )
              .slice(0, 20)
          : [],
      });
    }),
    http.get(ordersUrl, ({ request }) => {
      const url = new URL(request.url);
      api.listQueries.push(url.search);

      if (
        !api.portfolioCustomerIds.includes(
          url.searchParams.get("customerId") ?? "",
        )
      ) {
        return problem(404);
      }

      return HttpResponse.json({
        orders: [...drafts.values()].map(summarize),
      });
    }),
    http.post(ordersUrl, async ({ request }) => {
      const body = (await request.json()) as CreateBody;
      api.creations.push(body);
      await api.creationGate;

      if (!api.portfolioCustomerIds.includes(body.customerId)) {
        return problem(404);
      }

      const status = drafts.has(body.draftId) ? 200 : 201;

      if (status === 201) {
        drafts.set(
          body.draftId,
          withCredit({
            ...firstDraft,
            id: body.draftId,
            totalCents: 0,
            items: [],
          }),
        );

        if (api.createsUnassigned) {
          api.unassignedIds.add(body.draftId);
        }
      }

      api.creationStatuses.push(status);

      // The draft stays saved even when its response never arrives.
      if (api.loseNextCreationResponse) {
        api.loseNextCreationResponse = false;

        return HttpResponse.error();
      }

      return HttpResponse.json({ id: body.draftId }, { status });
    }),
    http.get(`${ordersUrl}/:id`, ({ params }) => {
      api.detailRequests.push(String(params.id));

      if (api.notEditableIds.has(String(params.id))) {
        return HttpResponse.json(
          {
            type: "urn:distrilux:problem:order-not-editable",
            title: "Server title",
            detail: "SERVER DETAIL",
            status: 409,
          },
          { status: 409 },
        );
      }

      const draft = drafts.get(String(params.id));

      return draft ? answerDraft(draft) : problem(404);
    }),
    // An order that left DRAFT here is outside the send flow.
    http.get(`${ordersUrl}/:id/send`, ({ params }) => {
      const orderId = String(params.id);

      return HttpResponse.json(
        api.notEditableIds.has(orderId)
          ? snapshot({ orderId, status: "REJECTED", draftRevision: null })
          : snapshot({ orderId }),
      );
    }),
    http.put(`${ordersUrl}/:id/items`, async ({ params, request }) => {
      const body = (await request.json()) as {
        items: { productId: string; quantity: number }[];
      };
      api.replacements.push(body);
      api.savesInFlight += 1;
      api.maxSavesInFlight = Math.max(api.maxSavesInFlight, api.savesInFlight);
      await api.saveGates.shift();
      api.savesInFlight -= 1;
      const draft = drafts.get(String(params.id));

      if (api.failSave || !draft) {
        return problem(500);
      }

      if (api.rejectInvalidProduct) {
        return HttpResponse.json(
          {
            type: "urn:distrilux:problem:invalid-draft-product",
            title: "Server title",
            detail: "SERVER DETAIL",
            status: 400,
          },
          { status: 400 },
        );
      }

      const saved = withCredit({
        ...replaceItems(draft, body.items),
        availableCreditCents: api.creditAfterSave ?? draft.availableCreditCents,
      });
      drafts.set(saved.id, saved);

      return answerDraft(saved);
    }),
  );

  return api;
}

function queryControl(name: RegExp) {
  const draftRow = screen
    .queryAllByRole("row")
    .find(
      (row) =>
        within(row).queryByText(name) &&
        within(row).queryByRole("link", { name: /^Pedido / }),
    );
  return (
    screen.queryByRole("link", { name }) ??
    screen.queryByRole("button", { name }) ??
    (draftRow ? within(draftRow).getByRole("link", { name: /^Pedido / }) : null)
  );
}

function findControl(name: RegExp) {
  return waitFor(() => {
    const control = queryControl(name);
    expect(control, `link or button named ${name}`).not.toBeNull();

    return control as HTMLElement;
  });
}

// Layout is not specified: a line or a search result is the innermost list item,
// row, group or article that names the product and holds the given action.
const addName = /adicionar/i;
const removeName = /remover|excluir/i;
const savedText = /\bsalv[oa]s?\b/i;
const exceededText = /exced|acima do|ultrapass/i;
const limitText = /\b50\b.*(produtos|itens)|(produtos|itens|limite).*\b50\b/i;

function queryEntries(description: string, action: RegExp) {
  const matches = ["listitem", "row", "group", "article"]
    .flatMap((role) => screen.queryAllByRole(role))
    .filter(
      (element) =>
        // A fieldset only disables controls; it is never a product entry.
        element.tagName !== "FIELDSET" &&
        element.textContent?.includes(description) &&
        within(element).queryAllByRole("button", { name: action }).length > 0,
    );

  return matches.filter(
    (element) =>
      !matches.some((other) => other !== element && element.contains(other)),
  );
}

function findEntry(description: string, action: RegExp) {
  return waitFor(() => {
    const entries = queryEntries(description, action);
    expect(entries, `${description} with ${action}`).toHaveLength(1);

    return entries[0] as HTMLElement;
  });
}

function quantityIn(entry: HTMLElement) {
  return (within(entry).queryByRole("spinbutton") ??
    within(entry).getByRole("textbox")) as HTMLInputElement;
}

// Pasting avoids intermediate values such as "1" while entering "1.5".
async function enterQuantity(input: HTMLElement, value: string) {
  const user = userEvent.setup();

  await user.clear(input);
  await user.paste(value);
  await user.tab();
}

async function searchProducts(query: string) {
  const name = /produto|buscar|pesquisar/i;
  const input = await waitFor(() => {
    const found =
      screen.queryByRole("searchbox") ??
      screen.queryByRole("combobox", { name }) ??
      screen.queryByRole("textbox", { name });
    expect(found, "product search field").not.toBeNull();

    return found as HTMLElement;
  });
  const user = userEvent.setup();

  await user.clear(input);
  await user.type(input, `${query}{Enter}`);
}

async function addProduct(description: string, quantity: number) {
  await searchProducts(description);
  const result = await findEntry(description, addName);
  const user = userEvent.setup();

  await user.clear(quantityIn(result));
  await user.type(quantityIn(result), String(quantity));
  await user.click(within(result).getByRole("button", { name: addName }));
}

function expectShown(text: RegExp) {
  expect(screen.queryAllByText(text), `text ${text}`).not.toHaveLength(0);
}

// Explanations have no specified wording. These stems only tell them apart:
// "unavailable" must not read as the "no longer editable" reason.
const unavailableText = /dispon/i;
const inactiveText = /inativ/i;
const notEditableText =
  /edit(á|ad)|edição|não é mais (um )?rascunho|deixou de ser/i;

// Loses the first creation response and returns what the retryable alert says.
async function createWithLostResponse(api: ReturnType<typeof handleOrders>) {
  api.loseNextCreationResponse = true;
  const router = renderAt(entryPath);
  const user = userEvent.setup();

  await user.click(await findControl(createName));
  const transientText = (await screen.findByRole("alert")).textContent;
  const draftId = api.creations[0]?.draftId ?? "";
  expect(api.drafts.has(draftId)).toBe(true);

  return {
    router,
    draftId,
    transientText,
    retry: async () => user.click(await findControl(retryName)),
  };
}

function expectNoItemControls() {
  expect(screen.queryByRole("spinbutton")).not.toBeInTheDocument();
  expect(screen.queryByRole("searchbox")).not.toBeInTheDocument();
  expect(screen.queryByDisplayValue("3")).not.toBeInTheDocument();
  expect(queryControl(addName)).toBeNull();
  expect(queryControl(removeName)).toBeNull();
}

function createGate() {
  let release = () => {};
  const promise = new Promise<void>((resolve) => {
    release = resolve;
  });

  return { promise, release };
}

describe("seller product search and item editing", () => {
  beforeEach(() => {
    handleIdentity(() => HttpResponse.json(buildUser("SELLER")));
  });

  it.each(["P0099", "Sponge"])(
    "shows catalog fields for the products matching %s",
    async (query) => {
      const api = handleOrders();
      renderAt(editorPath(firstDraft.id));

      await searchProducts(query);

      const result = await findEntry(sponge.description, addName);
      expect(result).toHaveTextContent(sponge.erpId);
      expect(result).toHaveTextContent(sponge.unit);
      expect(result).toHaveTextContent(/R\$\s*4,50/);
      expect(queryEntries(detergent.description, addName)).toHaveLength(0);
      expect(api.productQueries.at(-1)).toBe(query);
    },
  );

  it.each(["0", "-1", "1.5"])(
    "rejects the quantity %s with an explanation and saves nothing",
    async (value) => {
      const api = handleOrders();
      renderAt(editorPath(firstDraft.id));
      const line = await findEntry(soap.description, removeName);

      await enterQuantity(quantityIn(line), value);

      expect(await screen.findByRole("alert")).toBeInTheDocument();
      expect(api.replacements).toHaveLength(0);
      expect(api.drafts.get(firstDraft.id)).toEqual(firstDraft);
    },
  );

  it("sums a repeated product on one line and updates its subtotal", async () => {
    const api = handleOrders();
    renderAt(editorPath(firstDraft.id));

    await addProduct(sponge.description, 2);
    await waitFor(() =>
      expect(api.drafts.get(firstDraft.id)?.totalCents).toBe(2400),
    );
    await addProduct(sponge.description, 3);

    await waitFor(() =>
      expect(api.drafts.get(firstDraft.id)?.totalCents).toBe(3750),
    );
    expect(api.replacements.at(-1)).toEqual({
      items: [
        { productId: soap.id, quantity: 3 },
        { productId: sponge.id, quantity: 5 },
      ],
    });
    const line = await findEntry(sponge.description, removeName);
    expect(quantityIn(line).value).toBe("5");
    await waitFor(() => expect(line).toHaveTextContent(/R\$\s*22,50/));
    expect(line).toHaveTextContent(/R\$\s*4,50/);
    expectShown(/R\$\s*37,50/);
  });

  it("removes items by sending the complete remaining set", async () => {
    const api = handleOrders();
    const draft = buildDraft(firstDraft.id, [
      buildItem(soap, 3),
      buildItem(sponge, 2),
    ]);
    api.drafts.set(draft.id, draft);
    renderAt(editorPath(draft.id));
    const user = userEvent.setup();

    const soapLine = await findEntry(soap.description, removeName);
    await user.click(
      within(soapLine).getByRole("button", { name: removeName }),
    );

    await waitFor(() =>
      expect(api.replacements.at(-1)).toEqual({
        items: [{ productId: sponge.id, quantity: 2 }],
      }),
    );
    await waitFor(() =>
      expect(queryEntries(soap.description, removeName)).toHaveLength(0),
    );

    const spongeLine = await findEntry(sponge.description, removeName);
    await user.click(
      within(spongeLine).getByRole("button", { name: removeName }),
    );

    await waitFor(() => expect(api.replacements.at(-1)).toEqual({ items: [] }));
    await waitFor(() =>
      expect(queryEntries(sponge.description, removeName)).toHaveLength(0),
    );
    expectShown(/R\$\s*0,00/);
  });

  it("flags an inactive saved product and saves the rest once it is removed", async () => {
    const api = handleOrders();
    const draft = buildDraft(firstDraft.id, [
      buildItem(soap, 3),
      buildItem(sponge, 2),
    ]);
    api.drafts.set(draft.id, draft);
    api.inactiveProductIds.add(sponge.id);
    renderAt(editorPath(draft.id));
    const user = userEvent.setup();

    const spongeLine = await findEntry(sponge.description, removeName);
    expect(spongeLine).toHaveTextContent(inactiveText);
    expect(await findEntry(soap.description, removeName)).not.toHaveTextContent(
      inactiveText,
    );

    await user.click(
      within(spongeLine).getByRole("button", { name: removeName }),
    );

    await waitFor(() =>
      expect(api.replacements.at(-1)).toEqual({
        items: [{ productId: soap.id, quantity: 3 }],
      }),
    );
    await waitFor(() =>
      expect(queryEntries(sponge.description, removeName)).toHaveLength(0),
    );
  });

  it("explains a save refused for an inactive product without offering a retry", async () => {
    const api = handleOrders();
    api.rejectInvalidProduct = true;
    renderAt(editorPath(firstDraft.id));
    const line = await findEntry(soap.description, removeName);

    await enterQuantity(quantityIn(line), "5");

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(inactiveText);
    expect(alert).not.toHaveTextContent("SERVER DETAIL");
    expect(queryControl(retryName)).toBeNull();
    expect(screen.getByDisplayValue("5")).toBeInTheDocument();
    expect(api.drafts.get(firstDraft.id)).toEqual(firstDraft);
  });

  it("blocks a 51st distinct product but still sums an existing one", async () => {
    const api = handleOrders();
    const draft = buildDraft(
      firstDraft.id,
      bulkProducts.map((product) => buildItem(product, 1)),
    );
    api.drafts.set(draft.id, draft);
    renderAt(editorPath(draft.id));

    await addProduct(sponge.description, 1);

    await waitFor(() => expectShown(limitText));
    expect(api.replacements).toHaveLength(0);
    expect(queryEntries(sponge.description, removeName)).toHaveLength(0);

    await addProduct("Bulk Item 07", 2);

    await waitFor(() => expect(api.replacements).toHaveLength(1));
    const sent = api.replacements[0] as {
      items: { productId: string; quantity: number }[];
    };
    expect(sent.items).toHaveLength(50);
    expect(sent.items).toContainEqual({
      productId: bulkProducts[6]?.id,
      quantity: 3,
    });
  }, 60_000);

  it("updates credit values and flags an excess without blocking saves", async () => {
    const api = handleOrders();
    const draft = buildDraft(firstDraft.id, [buildItem(soap, 3)], 2000);
    api.drafts.set(draft.id, draft);
    api.creditAfterSave = 2200;
    renderAt(editorPath(draft.id));
    const line = await findEntry(soap.description, removeName);
    expectShown(/R\$\s*15,00/);
    expectShown(/R\$\s*20,00/);
    expect(screen.queryByText(exceededText)).not.toBeInTheDocument();

    await enterQuantity(quantityIn(line), "5");

    await waitFor(() => expectShown(exceededText));
    expectShown(/R\$\s*25,00/);
    await waitFor(() => expectShown(/R\$\s*22,00/));

    await enterQuantity(quantityIn(line), "6");

    await waitFor(() =>
      expect(api.drafts.get(draft.id)?.totalCents).toBe(3000),
    );
    await waitFor(() => expectShown(/R\$\s*30,00/));
    expectShown(exceededText);
  });

  it("keeps the newest edit when an earlier save answers later", async () => {
    const api = handleOrders();
    const first = createGate();
    const second = createGate();
    api.saveGates = [first.promise, second.promise];
    renderAt(editorPath(firstDraft.id));
    const line = await findEntry(soap.description, removeName);

    await enterQuantity(quantityIn(line), "4");
    await waitFor(() => expect(api.replacements).toHaveLength(1));
    await enterQuantity(quantityIn(line), "6");
    first.release();

    // The second replacement is still pending, after the first one answered.
    await waitFor(() => expect(api.replacements).toHaveLength(2));
    expect(quantityIn(line).value).toBe("6");
    second.release();

    await waitFor(() =>
      expect(api.drafts.get(firstDraft.id)?.totalCents).toBe(3000),
    );
    await waitFor(() => expectShown(savedText));
    expect(api.replacements).toEqual([
      { items: [{ productId: soap.id, quantity: 4 }] },
      { items: [{ productId: soap.id, quantity: 6 }] },
    ]);
    expect(api.maxSavesInFlight).toBe(1);
    expect(quantityIn(line).value).toBe("6");

    cleanup();
    renderAt(editorPath(firstDraft.id));

    const reopened = await findEntry(soap.description, removeName);
    expect(quantityIn(reopened).value).toBe("6");
    expectShown(/R\$\s*30,00/);
  });
});

describe("seller order drafts", () => {
  beforeEach(() => {
    handleIdentity(() => HttpResponse.json(buildUser("SELLER")));
  });

  it("shows the customer's saved drafts and a way to create one on entry", async () => {
    const api = handleOrders();

    renderAt(entryPath);

    expect(await findControl(firstTotal)).toBeInTheDocument();
    expect(await findControl(secondTotal)).toBeInTheDocument();
    expect(await findControl(createName)).toBeInTheDocument();
    const query = new URLSearchParams(api.listQueries.at(-1));
    expect(query.get("customerId")).toBe(customerId);
    expect(query.get("status")).toBe("DRAFT");
    expect(api.creations).toHaveLength(0);
  });

  it("resumes the selected draft without creating another", async () => {
    const api = handleOrders();
    const router = renderAt(entryPath);

    await userEvent.setup().click(await findControl(secondTotal));

    expect(
      await screen.findByText(/Sample Detergent/, {
        ignore: "script, style, option",
      }),
    ).toBeInTheDocument();
    expect(screen.getByDisplayValue("7")).toBeInTheDocument();
    expect(screen.queryByText(/Sample Soap/)).not.toBeInTheDocument();
    expect(router.state.location.pathname).toBe(editorPath(secondDraft.id));
    expect(api.creations).toHaveLength(0);

    await router.navigate(-1);

    expect(await findControl(firstTotal)).toBeInTheDocument();
    expect(await findControl(secondTotal)).toBeInTheDocument();
  });

  it("creates an independent draft with a new ID on each explicit action", async () => {
    const api = handleOrders();
    const router = renderAt(entryPath);
    const user = userEvent.setup();

    await user.click(await findControl(createName));
    await waitFor(() => expect(api.creations).toHaveLength(1));
    const firstId = api.creations[0]?.draftId ?? "";

    expect(api.creations[0]).toEqual({ draftId: firstId, customerId });
    expect(firstId).toMatch(/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i);
    await waitFor(() =>
      expect(router.state.location.pathname).toBe(editorPath(firstId)),
    );

    await router.navigate(-1);
    expect(await findControl(firstTotal)).toBeInTheDocument();
    expect(await findControl(secondTotal)).toBeInTheDocument();
    await user.click(await findControl(createName));

    await waitFor(() => expect(api.creations).toHaveLength(2));
    expect(api.creations[1]?.draftId).not.toBe(firstId);
  });

  it("sends one creation request for a double click", async () => {
    const api = handleOrders();
    let releaseCreation = () => {};
    api.creationGate = new Promise((resolve) => {
      releaseCreation = resolve;
    });
    const router = renderAt(entryPath);

    await userEvent.setup().dblClick(await findControl(createName));
    await waitFor(() => expect(api.creations).not.toHaveLength(0));
    releaseCreation();

    await waitFor(() =>
      expect(router.state.location.pathname).toMatch(
        /^\/pedidos\/[^/]+\/editar$/,
      ),
    );
    expect(api.creations).toHaveLength(1);
  });

  it("opens the saved draft when a lost creation response is retried", async () => {
    const api = handleOrders();
    api.loseNextCreationResponse = true;
    const router = renderAt(entryPath);
    const user = userEvent.setup();

    await user.click(await findControl(createName));
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    const draftId = api.creations[0]?.draftId ?? "";
    expect(api.drafts.has(draftId)).toBe(true);
    await user.click(await findControl(retryName));

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(editorPath(draftId)),
    );
    expect(api.creations).toEqual([
      { draftId, customerId },
      { draftId, customerId },
    ]);
    expect(api.creationStatuses).toEqual([201, 200]);
    expect([...api.drafts.keys()]).toEqual([
      firstDraft.id,
      secondDraft.id,
      draftId,
    ]);

    await router.navigate(-1);

    expect(await findControl(firstTotal)).toBeInTheDocument();
    expect(await findControl(secondTotal)).toBeInTheDocument();
  });

  it("stays on entry when the retry finds the customer no longer accessible", async () => {
    const api = handleOrders();
    const { router, draftId, transientText, retry } =
      await createWithLostResponse(api);
    api.portfolioCustomerIds = [];

    await retry();

    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(unavailableText),
    );
    const alert = screen.getByRole("alert");
    // Managers have no portfolio, so the reason names none.
    expect(alert).not.toHaveTextContent(/carteira/i);
    expect(alert.textContent).not.toBe(transientText);
    expect(alert).not.toHaveTextContent(notEditableText);
    expect(alert).not.toHaveTextContent("SERVER DETAIL");
    expect(api.creations).toEqual([
      { draftId, customerId },
      { draftId, customerId },
    ]);
    expect(router.state.location.pathname).toBe("/pedidos/novo");
    expect(api.detailRequests).toHaveLength(0);
    expect(api.replacements).toHaveLength(0);
    expectNoItemControls();
  });

  it("explains that a replayed order is no longer editable", async () => {
    const api = handleOrders();
    const { router, draftId, transientText, retry } =
      await createWithLostResponse(api);
    // The saved order gained items and started being sent before the retry.
    api.drafts.set(draftId, buildDraft(draftId, [buildItem(soap, 3)]));
    api.notEditableIds.add(draftId);

    await retry();

    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(notEditableText),
    );
    const alert = screen.getByRole("alert");
    expect(alert.textContent).not.toBe(transientText);
    expect(alert).not.toHaveTextContent("SERVER DETAIL");
    expect(api.creations).toEqual([
      { draftId, customerId },
      { draftId, customerId },
    ]);
    expect(api.creationStatuses).toEqual([201, 200]);
    expect(router.state.location.pathname).toBe(editorPath(draftId));
    expect(api.detailRequests).toContain(draftId);
    expect(api.replacements).toHaveLength(0);
    expect(api.productQueries).toHaveLength(0);
    expectNoItemControls();
  });

  it("keeps a failed autosave visible and saves it on retry", async () => {
    const api = handleOrders();
    api.failSave = true;
    renderAt(editorPath(firstDraft.id));
    const user = userEvent.setup();
    const quantity = await screen.findByDisplayValue("3");

    await user.clear(quantity);
    await user.type(quantity, "5");
    await user.tab();

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(screen.getByDisplayValue("5")).toBeInTheDocument();
    expect(api.drafts.get(firstDraft.id)?.totalCents).toBe(1500);

    api.failSave = false;
    await user.click(await findControl(retryName));

    await waitFor(() =>
      expect(api.drafts.get(firstDraft.id)?.totalCents).toBe(2500),
    );
    expect(api.replacements.at(-1)).toEqual({
      items: [{ productId: firstDraft.items[0]?.productId, quantity: 5 }],
    });
    await waitFor(() =>
      expect(screen.queryByRole("alert")).not.toBeInTheDocument(),
    );
    expect(screen.getByDisplayValue("5")).toBeInTheDocument();
    expect(screen.getAllByText(/R\$\s*25,00/).length).toBeGreaterThan(0);
  });
});

describe("manager order drafts", () => {
  beforeEach(() => {
    handleIdentity(() => HttpResponse.json(buildUser("MANAGER")));
  });

  it("creates one unassigned draft when a lost creation response is retried", async () => {
    const api = handleOrders();
    api.createsUnassigned = true;
    const { router, draftId, retry } = await createWithLostResponse(api);

    await retry();

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(editorPath(draftId)),
    );
    expect(await screen.findByRole("searchbox")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(api.creations).toStrictEqual([
      { draftId, customerId },
      { draftId, customerId },
    ]);
    expect(api.creationStatuses).toEqual([201, 200]);
    expect([...api.drafts.keys()]).toEqual([
      firstDraft.id,
      secondDraft.id,
      draftId,
    ]);
  });

  it("saves, reopens and keeps editing an unassigned draft", async () => {
    const api = handleOrders();
    api.unassignedIds.add(firstDraft.id);
    renderAt(editorPath(firstDraft.id));

    await addProduct(sponge.description, 2);

    await waitFor(() => expectShown(savedText));
    await waitFor(() => expectShown(/R\$\s*24,00/));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    cleanup();
    renderAt(editorPath(firstDraft.id));

    const line = await findEntry(sponge.description, removeName);
    expect(quantityIn(line).value).toBe("2");
    expectShown(/R\$\s*24,00/);

    await enterQuantity(quantityIn(line), "4");

    await waitFor(() =>
      expect(api.drafts.get(firstDraft.id)?.totalCents).toBe(3300),
    );
    await waitFor(() => expectShown(/R\$\s*33,00/));
    await waitFor(() => expectShown(savedText));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("resumes and saves a draft initiated by a seller", async () => {
    const api = handleOrders();
    const router = renderAt(entryPath);

    await userEvent.setup().click(await findControl(secondTotal));
    const line = await findEntry(detergent.description, removeName);
    await enterQuantity(quantityIn(line), "8");

    await waitFor(() =>
      expect(api.drafts.get(secondDraft.id)?.totalCents).toBe(7200),
    );
    await waitFor(() => expectShown(/R\$\s*72,00/));
    await waitFor(() => expectShown(savedText));
    expect(router.state.location.pathname).toBe(editorPath(secondDraft.id));
    expect(api.creations).toHaveLength(0);
  });
});

describe("change of authenticated actor without sign-out", () => {
  const previousActors = [
    {
      label: "a manager",
      user: {
        ...buildUser("MANAGER"),
        id: "60000000-0000-4000-8000-000000000001",
      },
    },
    {
      label: "another seller",
      user: {
        ...buildUser("SELLER"),
        id: "60000000-0000-4000-8000-000000000002",
      },
    },
  ];

  // Opens the second draft as the previous actor, so list and detail are cached.
  async function openAsPreviousActor(user: ReturnType<typeof buildUser>) {
    const session = { user };
    const identityRequests = handleIdentity(() =>
      HttpResponse.json(session.user),
    );
    const api = handleOrders();
    const queryClient = createQueryClient();
    const router = renderAt(entryPath, queryClient);

    await userEvent.setup().click(await findControl(secondTotal));
    await findEntry(detergent.description, removeName);

    return { api, identityRequests, queryClient, router, session };
  }

  it.each(previousActors)(
    "hides the list and detail cached by $label from a seller",
    async ({ user }) => {
      const { api, identityRequests, queryClient, router, session } =
        await openAsPreviousActor(user);
      // The next identity arrives only through the route's own check.
      session.user = buildUser("SELLER");
      const checks = identityRequests.length;
      // Transient failures leave nothing but the cache to render from.
      let refused = 0;
      server.use(
        http.get(ordersUrl, () => {
          refused += 1;

          return problem(500);
        }),
        http.get(`${ordersUrl}/:id`, () => {
          refused += 1;

          return problem(500);
        }),
      );
      const settled = (requests: number) =>
        waitFor(
          () => {
            expect(refused).toBe(requests);
            expect(queryClient.isFetching()).toBe(0);
          },
          { timeout: 5_000 },
        );

      await router.navigate("/clientes");
      await waitFor(() =>
        expect(identityRequests.length).toBeGreaterThan(checks),
      );
      await router.navigate(entryPath);
      await settled(2);

      expect(queryControl(firstTotal)).toBeNull();
      expect(queryControl(secondTotal)).toBeNull();

      await router.navigate(editorPath(secondDraft.id));
      await settled(4);

      expect(screen.queryByDisplayValue("7")).not.toBeInTheDocument();
      expect(screen.queryByText(/Sample Detergent/)).not.toBeInTheDocument();
      expect(screen.getByRole("alert")).toBeInTheDocument();
      expect(api.replacements).toHaveLength(0);
    },
    20_000,
  );

  it.each(previousActors)(
    "drops the pending edit of $label when the open editor finds a new actor",
    async ({ user }) => {
      const { api, identityRequests, session } =
        await openAsPreviousActor(user);
      api.failSave = true;
      const line = await findEntry(detergent.description, removeName);
      await enterQuantity(quantityIn(line), "8");
      expect(await screen.findByRole("alert")).toBeInTheDocument();

      // A refused search makes the open page check the session again.
      session.user = buildUser("SELLER");
      const checks = identityRequests.length;
      server.use(http.get(apiUrl("api/v1/products"), () => problem(403)));
      await searchProducts("Sponge");
      await waitFor(() =>
        expect(identityRequests.length).toBeGreaterThan(checks),
      );

      await waitFor(() =>
        expect(screen.queryByDisplayValue("8")).not.toBeInTheDocument(),
      );
      expect(await screen.findByDisplayValue("7")).toBeInTheDocument();
      expect(queryControl(retryName)).toBeNull();
      expect(api.replacements).toHaveLength(1);
    },
  );

  describe("autosave queued behind an earlier save", () => {
    // Leaves one save of the actor on the wire and a newer one queued behind it,
    // made on a second visit to the same editor.
    async function queueBehindPendingSave(user: ReturnType<typeof buildUser>) {
      const context = await openAsPreviousActor(user);
      const { api, identityRequests, router } = context;
      const gate = createGate();
      api.saveGates = [gate.promise];

      try {
        const line = await findEntry(detergent.description, removeName);
        await enterQuantity(quantityIn(line), "8");
        await waitFor(() => expect(api.replacements).toHaveLength(1));

        await router.navigate(entryPath);
        await findControl(secondTotal);
        const checks = identityRequests.length;
        await router.navigate(editorPath(secondDraft.id));
        await waitFor(() =>
          expect(identityRequests.length).toBeGreaterThan(checks),
        );

        const revisited = await findEntry(detergent.description, removeName);
        await enterQuantity(quantityIn(revisited), "9");
        await waitFor(() => expect(context.queryClient.isMutating()).toBe(2));
        expect(api.replacements).toHaveLength(1);
      } catch (failure) {
        gate.release();
        throw failure;
      }

      return { ...context, release: gate.release };
    }

    const sent = (quantity: number) => ({
      items: [{ productId: detergent.id, quantity }],
    });

    it.each(previousActors)(
      "sends the queued save of $label while the actor is unchanged",
      async ({ user }) => {
        const { api, queryClient, release } =
          await queueBehindPendingSave(user);

        release();

        await waitFor(() => expect(queryClient.isMutating()).toBe(0));
        expect(api.replacements).toEqual([sent(8), sent(9)]);
        await waitFor(() => expectShown(savedText));
        expect(screen.getByDisplayValue("9")).toBeInTheDocument();
      },
    );

    it.each([
      ...previousActors,
      // The same person whose role changed is also a new actor.
      {
        label: "the same user as manager",
        user: buildUser("MANAGER"),
      },
    ])(
      "never sends the queued save of $label under a new actor",
      async ({ user }) => {
        const { api, identityRequests, queryClient, release, session } =
          await queueBehindPendingSave(user);

        try {
          // A refused search makes the open page check the session again.
          session.user = buildUser("SELLER");
          const checks = identityRequests.length;
          server.use(http.get(apiUrl("api/v1/products"), () => problem(403)));
          await searchProducts("Sponge");
          await waitFor(() =>
            expect(identityRequests.length).toBeGreaterThan(checks),
          );
          // The new actor's editor replaced the one holding the queued edit.
          await waitFor(() =>
            expect(screen.queryByDisplayValue("9")).not.toBeInTheDocument(),
          );
          expect(await screen.findByDisplayValue("7")).toBeInTheDocument();
        } finally {
          release();
        }

        await waitFor(() => expect(queryClient.isMutating()).toBe(0));
        expect(api.replacements).toEqual([sent(8)]);
        expect(screen.queryByRole("alert")).not.toBeInTheDocument();
        expect(screen.getByDisplayValue("7")).toBeInTheDocument();

        // The queue of this draft stays usable for the new actor.
        const line = await findEntry(detergent.description, removeName);
        await enterQuantity(quantityIn(line), "6");

        await waitFor(() =>
          expect(api.replacements).toEqual([sent(8), sent(6)]),
        );
        await waitFor(() => expect(queryClient.isMutating()).toBe(0));
        expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      },
    );
  });
});

describe("order builder access for other roles", () => {
  const cases = ["FINANCE", "ADMIN"].flatMap((role) =>
    [entryPath, editorPath(firstDraft.id)].map((path) => ({ role, path })),
  );

  it.each(cases)(
    "blocks $role at $path without requesting orders",
    async ({ role, path }) => {
      handleIdentity(() => HttpResponse.json(buildUser(role)));
      const api = handleOrders();

      renderAt(path);

      expect(
        await screen.findByText("Você não tem acesso a esta página"),
      ).toBeInTheDocument();
      expect(queryControl(createName)).toBeNull();
      expect(screen.queryByDisplayValue("3")).not.toBeInTheDocument();
      expect(api.listQueries).toHaveLength(0);
      expect(api.creations).toHaveLength(0);
      expect(api.detailRequests).toHaveLength(0);
      expect(api.productQueries).toHaveLength(0);
      expect(api.replacements).toHaveLength(0);
    },
  );
});

// The customer card names the customer in the list of drafts.
function handleCard(readable: boolean) {
  server.use(
    http.get(apiUrl("api/v1/customers/:id"), () =>
      readable
        ? HttpResponse.json({
            id: customerId,
            erpId: "C0101",
            name: "Construções Sobral",
            cnpj: "61636375000137",
            city: "Recife",
            state: "PE",
            segment: "Construção",
            status: "ACTIVE",
            seller: null,
            erpSellerName: null,
            credit: {
              limitCents: 1_000_000,
              openCents: 0,
              overdueCents: 0,
              availableCents: 1_000_000,
            },
            overdueReceivables: [],
            erpRefreshedAt: "2026-12-10T15:30:00.000Z",
            newOrder: { allowed: true, reason: null },
            risk: null,
          })
        : problem(404),
    ),
  );
}

describe("customer named in the list of drafts", () => {
  beforeEach(() => {
    handleIdentity(() => HttpResponse.json(buildUser("SELLER")));
  });

  it("follows the title with the customer's name and code and lists each draft", async () => {
    handleOrders();
    handleCard(true);
    renderAt(entryPath);

    const title = await screen.findByRole("heading", {
      level: 1,
      name: "Rascunhos do cliente",
    });
    const name = await screen.findByText(/Construções Sobral/);

    expect(name).toHaveTextContent("Construções Sobral · C0101");
    expect(
      title.compareDocumentPosition(name) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    const link = await screen.findByRole("link", { name: "Pedido 10000000" });
    const row = link.closest("tr") as HTMLElement;
    expect(row).toHaveTextContent(/R\$\s*15,00/);
    expect(row).toHaveTextContent(/\d{2}\/\d{2}\/\d{4}/);
    expect(
      screen.getByRole("link", { name: "Pedido 20000000" }),
    ).toBeInTheDocument();
  });

  it("leaves the list usable without the name when the card cannot be read", async () => {
    handleOrders();
    handleCard(false);
    renderAt(entryPath);

    expect(
      await screen.findByRole("link", { name: "Pedido 10000000" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1, name: "Rascunhos do cliente" }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Construções Sobral/)).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Novo pedido" }),
    ).toBeInTheDocument();
  });

  it("shows the current submission state when a retried creation finds an order being sent", async () => {
    const api = handleOrders();
    const { draftId, retry } = await createWithLostResponse(api);
    api.drafts.set(draftId, buildDraft(draftId, [buildItem(soap, 3)]));
    api.notEditableIds.add(draftId);
    server.use(
      http.get(`${ordersUrl}/:id/send`, ({ params }) =>
        HttpResponse.json(
          snapshot({
            orderId: String(params.id),
            status: "SENDING",
            draftRevision: null,
            nextAction: "wait",
          }),
        ),
      ),
    );

    await retry();

    expect(await screen.findByText("Enviando ao ERP")).toBeInTheDocument();
    expect(
      screen.getByText("Aguardando a confirmação do ERP."),
    ).toBeInTheDocument();
    expectNoItemControls();
  });
});

describe("product suggestions while typing", () => {
  beforeEach(() => {
    handleIdentity(() => HttpResponse.json(buildUser("SELLER")));
  });

  const findSearchField = () =>
    screen.findByRole("searchbox", {
      name: "Buscar produto por código ou descrição",
    });
  const sleep = (ms: number) =>
    new Promise((resolve) => setTimeout(resolve, ms));

  it("suggests 200 ms after the last keystroke without pressing Buscar", async () => {
    const api = handleOrders();
    renderAt(editorPath(firstDraft.id));
    const field = await findSearchField();
    const user = userEvent.setup();

    await user.type(field, "spo");
    const typedAt = Date.now();

    expect(api.productQueries).toEqual([]);
    await sleep(120);
    expect(api.productQueries).toEqual([]);
    await waitFor(() => expect(api.productQueries).toEqual(["spo"]));
    expect(Date.now() - typedAt).toBeGreaterThanOrEqual(190);
    expect(await findEntry(sponge.description, addName)).toBeInTheDocument();
  });

  it("makes no request for one character, keeps the suggestions and searches on Enter", async () => {
    const api = handleOrders();
    renderAt(editorPath(firstDraft.id));
    const field = await findSearchField();
    const user = userEvent.setup();
    await user.type(field, "spo");
    await findEntry(sponge.description, addName);

    await user.type(field, "{Backspace}{Backspace}");
    await sleep(400);

    expect(field).toHaveValue("s");
    expect(api.productQueries).toEqual(["spo"]);
    expect(queryEntries(sponge.description, addName)).toHaveLength(1);

    await user.type(field, "{Enter}");

    await waitFor(() => expect(api.productQueries).toEqual(["spo", "s"]));
  });

  it("clears the suggestions and shows the hint when the field is emptied", async () => {
    handleOrders();
    renderAt(editorPath(firstDraft.id));
    const field = await findSearchField();
    const hint =
      "Digite o código ou a descrição para ver sugestões de produtos ativos do ERP.";
    const user = userEvent.setup();
    await user.type(field, "spo");
    await findEntry(sponge.description, addName);
    expect(screen.queryByText(hint)).not.toBeInTheDocument();

    await user.clear(field);

    expect(await screen.findByText(hint)).toBeInTheDocument();
    expect(queryEntries(sponge.description, addName)).toHaveLength(0);
  });
});

describe("items section and save status", () => {
  beforeEach(() => {
    handleIdentity(() => HttpResponse.json(buildUser("SELLER")));
  });

  it("counts the items, names the columns and the remove action", async () => {
    handleOrders();
    renderAt(editorPath(firstDraft.id));

    expect(
      await screen.findByRole("heading", { name: "Itens do pedido" }),
    ).toBeInTheDocument();
    expect(screen.getByText("1 de 50 itens")).toBeInTheDocument();
    for (const column of [
      "Produto",
      "Preço unitário",
      "Quantidade",
      "Subtotal",
    ]) {
      expect(
        screen.getByRole("columnheader", { name: column }),
      ).toBeInTheDocument();
    }
    expect(
      screen.getByRole("button", { name: "Remover Sample Soap" }),
    ).toBeInTheDocument();
  });

  it("guides the person to the search when there are no items", async () => {
    const api = handleOrders();
    api.drafts.set(firstDraft.id, buildDraft(firstDraft.id, []));
    renderAt(editorPath(firstDraft.id));

    expect(
      await screen.findByText("Nenhum item no pedido."),
    ).toBeInTheDocument();
    expect(screen.getByText("0 de 50 itens")).toBeInTheDocument();
    expect(
      screen.getByText("Use a busca acima para incluir produtos."),
    ).toBeInTheDocument();
  });

  it("shows Salvando alterações… while a save is open and Alterações salvas after it", async () => {
    const api = handleOrders();
    const gate = createGate();
    api.saveGates.push(gate.promise);
    renderAt(editorPath(firstDraft.id));
    const line = await findEntry(soap.description, removeName);

    await enterQuantity(quantityIn(line), "5");

    expect(await screen.findByText("Salvando alterações…")).toBeInTheDocument();
    gate.release();
    expect(await screen.findByText("Alterações salvas")).toBeInTheDocument();
    expect(screen.queryByText("Salvando alterações…")).not.toBeInTheDocument();
  });

  it("shows Há alterações pendentes. when a save fails", async () => {
    const api = handleOrders();
    api.failSave = true;
    renderAt(editorPath(firstDraft.id));
    const line = await findEntry(soap.description, removeName);

    await enterQuantity(quantityIn(line), "5");

    expect(
      await screen.findByText("Há alterações pendentes."),
    ).toBeInTheDocument();
    expect(screen.queryByText("Alterações salvas")).not.toBeInTheDocument();
  });
});
