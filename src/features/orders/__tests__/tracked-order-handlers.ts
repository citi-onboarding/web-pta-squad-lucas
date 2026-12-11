import { http, HttpResponse } from "msw";

import { apiUrl } from "@/shared/testing/test-api-client";

import type { TrackedDetail, TrackedSummary } from "./tracked-order-fixtures";

const PAGE_SIZE = 20;
// Opaque to the web. The characters need encoding, so a rewritten cursor fails.
const CURSOR_PREFIX = "next+page/=&";

export function cursorAfter(count: number) {
  return `${CURSOR_PREFIX}${count}`;
}

export function problem(status: number) {
  return HttpResponse.json(
    { type: "about:blank", title: "Problem", status, detail: "Server text." },
    { status, headers: { "Content-Type": "application/problem+json" } },
  );
}

type ApiData = { orders?: TrackedSummary[]; details?: TrackedDetail[] };

// Plays the server's part: filters, pages of 20 and one 404 for any order the
// user cannot see. Every request URL is recorded.
export function trackedOrdersApi({ orders = [], details = [] }: ApiData = {}) {
  const requests: URL[] = [];

  const list = http.get(apiUrl("api/v1/orders/mine"), ({ request }) => {
    const url = new URL(request.url);
    requests.push(url);
    const customerId = url.searchParams.get("customerId");
    const sellerId = url.searchParams.get("sellerId");
    const status = url.searchParams.get("status");
    const cursor = url.searchParams.get("cursor");

    if (cursor !== null && !cursor.startsWith(CURSOR_PREFIX)) {
      return problem(400);
    }

    const matching = orders.filter(
      (order) =>
        (!customerId || order.customer.id === customerId) &&
        (!sellerId || order.seller?.id === sellerId) &&
        (!status || order.status === status),
    );
    const start = cursor ? Number(cursor.slice(CURSOR_PREFIX.length)) : 0;
    const end = start + PAGE_SIZE;

    return HttpResponse.json({
      orders: matching.slice(start, end),
      nextCursor: end < matching.length ? cursorAfter(end) : null,
    });
  });

  const detail = http.get(
    apiUrl("api/v1/orders/mine/:id"),
    ({ params, request }) => {
      requests.push(new URL(request.url));
      const order = details.find((entry) => entry.id === params.id);

      return order ? HttpResponse.json(order) : problem(404);
    },
  );

  return { handlers: [list, detail], requests };
}
