import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { ApiError } from "@/shared/lib/api/errors";
import { server } from "@/shared/testing/msw/server";
import { apiUrl, createTestApiClient } from "@/shared/testing/test-api-client";

import {
  DraftItemsError,
  createOrderDraft,
  openOrderDraft,
  replaceOrderDraftItems,
} from "../api/order-draft";

const DRAFT_ID = "30000000-0000-4000-8000-000000000001";
const ORDER_ID = "40000000-0000-4000-8000-000000000001";
const CUSTOMER_ID = "00000000-0000-4000-8000-000000000001";
const ITEMS = [{ productId: "product-P00014", quantity: 50 }];
const ORDERS_URL = apiUrl("api/v1/orders");
const ITEMS_URL = apiUrl(`api/v1/orders/${ORDER_ID}/items`);

type Seen = { method: string; path: string; body: unknown };

// Records every order request and answers like the existing order endpoints.
function handleOrders() {
  const seen: Seen[] = [];
  const record = async (request: Request): Promise<void> => {
    const text = await request.clone().text();

    seen.push({
      method: request.method,
      path: new URL(request.url).pathname,
      body: text ? JSON.parse(text) : null,
    });
  };

  server.use(
    http.post(ORDERS_URL, async ({ request }) => {
      await record(request);

      return HttpResponse.json({ id: ORDER_ID }, { status: 201 });
    }),
    http.put(ITEMS_URL, async ({ request }) => {
      await record(request);

      return HttpResponse.json({ id: ORDER_ID, items: [] });
    }),
  );

  return seen;
}

const client = () => createTestApiClient();

describe("createOrderDraft", () => {
  it("posts the draft id and the customer to the orders endpoint", async () => {
    const seen = handleOrders();

    await expect(
      createOrderDraft(client(), {
        draftId: DRAFT_ID,
        customerId: CUSTOMER_ID,
      }),
    ).resolves.toEqual({ id: ORDER_ID });

    expect(seen).toEqual([
      {
        method: "POST",
        path: "/api/v1/orders",
        body: { draftId: DRAFT_ID, customerId: CUSTOMER_ID },
      },
    ]);
  });

  it("rejects an answer without a valid order id", async () => {
    server.use(
      http.post(ORDERS_URL, () => HttpResponse.json({ id: "not-a-uuid" })),
    );

    await expect(
      createOrderDraft(client(), {
        draftId: DRAFT_ID,
        customerId: CUSTOMER_ID,
      }),
    ).rejects.toThrow();
  });
});

describe("replaceOrderDraftItems", () => {
  it("puts the items to the items endpoint of that order", async () => {
    const seen = handleOrders();

    await replaceOrderDraftItems(client(), ORDER_ID, ITEMS);

    expect(seen).toEqual([
      {
        method: "PUT",
        path: `/api/v1/orders/${ORDER_ID}/items`,
        body: { items: ITEMS },
      },
    ]);
  });
});

describe("openOrderDraft", () => {
  it("creates the draft and then replaces its items", async () => {
    const seen = handleOrders();

    await expect(
      openOrderDraft(client(), {
        draftId: DRAFT_ID,
        customerId: CUSTOMER_ID,
        items: ITEMS,
      }),
    ).resolves.toEqual({ id: ORDER_ID });

    expect(seen.map(({ method, path }) => `${method} ${path}`)).toEqual([
      "POST /api/v1/orders",
      `PUT /api/v1/orders/${ORDER_ID}/items`,
    ]);
    expect(seen[1]?.body).toEqual({ items: ITEMS });
  });

  it("sends no items request when there is no item", async () => {
    const seen = handleOrders();

    await expect(
      openOrderDraft(client(), {
        draftId: DRAFT_ID,
        customerId: CUSTOMER_ID,
        items: [],
      }),
    ).resolves.toEqual({ id: ORDER_ID });

    expect(seen.map(({ method }) => method)).toEqual(["POST"]);
  });

  it("does not send items when the creation fails", async () => {
    const seen = handleOrders();
    server.use(
      http.post(ORDERS_URL, () =>
        HttpResponse.json({ status: 409 }, { status: 409 }),
      ),
    );

    await expect(
      openOrderDraft(client(), {
        draftId: DRAFT_ID,
        customerId: CUSTOMER_ID,
        items: ITEMS,
      }),
    ).rejects.toMatchObject({ status: 409 });

    expect(seen).toEqual([]);
  });

  it("fails with a DraftItemsError that keeps the status of the items request", async () => {
    handleOrders();
    server.use(
      http.put(ITEMS_URL, () =>
        HttpResponse.json({ status: 400 }, { status: 400 }),
      ),
    );

    const failure = await openOrderDraft(client(), {
      draftId: DRAFT_ID,
      customerId: CUSTOMER_ID,
      items: ITEMS,
    }).catch((error: unknown) => error);

    expect(failure).toBeInstanceOf(DraftItemsError);
    expect((failure as DraftItemsError).cause).toBeInstanceOf(ApiError);
    expect((failure as DraftItemsError).cause).toMatchObject({ status: 400 });
  });

  it("never calls the send endpoint", async () => {
    const seen = handleOrders();

    await openOrderDraft(client(), {
      draftId: DRAFT_ID,
      customerId: CUSTOMER_ID,
      items: ITEMS,
    });

    expect(seen.some(({ path }) => path.endsWith("/send"))).toBe(false);
  });
});
