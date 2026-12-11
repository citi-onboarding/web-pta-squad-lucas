// Change s3-09-web-customer-refresh, design D3: the answer of a refresh replaces
// the card in the cache, and nothing else holds a copy.
import { MutationObserver, QueryClient } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { customerCardQueryOptions } from "../queries/customer-card-query";
import { customerRefreshMutationOptions } from "../queries/customer-refresh-mutation";
import type { CustomerCard, CustomerReader } from "../types/customer";

const id = "00000000-0000-4000-8000-000000000001";
const reader: CustomerReader = { id: "user-1", role: "SELLER" };

const card = (overrides: Partial<CustomerCard> = {}) =>
  ({
    id,
    name: "Construtora Maracatu Ltda",
    erpRefreshedAt: "2026-12-10T15:30:00.000Z",
    ...overrides,
  }) as CustomerCard;

function setup(request = vi.fn()) {
  const client = { request } as unknown as ApiClient;
  const queryClient = new QueryClient();
  const cardKey = customerCardQueryOptions(client, reader, id).queryKey;
  const options = customerRefreshMutationOptions(
    client,
    reader,
    id,
    queryClient,
  );

  return { client, queryClient, cardKey, options };
}

describe("customerRefreshMutationOptions", () => {
  it("posts to the refresh address with the injected client", async () => {
    const request = vi.fn().mockResolvedValue(card());
    const { options } = setup(request);

    await new MutationObserver(new QueryClient(), options).mutate();

    expect(request).toHaveBeenCalledTimes(1);
    expect(request.mock.calls[0]?.[0]).toBe(`api/v1/customers/${id}/refresh`);
    expect(request.mock.calls[0]?.[1]).toMatchObject({ method: "POST" });
  });

  it("replaces the card of the same reader and customer with the answer", async () => {
    const refreshed = card({ erpRefreshedAt: "2026-12-10T16:00:00.000Z" });
    const { options, queryClient, cardKey } = setup(
      vi.fn().mockResolvedValue(refreshed),
    );
    queryClient.setQueryData(cardKey, card());

    await new MutationObserver(queryClient, options).mutate();

    expect(queryClient.getQueryData(cardKey)).toEqual(refreshed);
  });

  it("does not touch the card of another reader", async () => {
    const { options, queryClient, client } = setup(
      vi.fn().mockResolvedValue(card({ erpRefreshedAt: null })),
    );
    const otherKey = customerCardQueryOptions(
      client,
      { id: "user-2", role: "MANAGER" },
      id,
    ).queryKey;
    queryClient.setQueryData(otherKey, card());

    await new MutationObserver(queryClient, options).mutate();

    expect(queryClient.getQueryData(otherKey)).toEqual(card());
  });

  it("cancels a card fetch in flight, so that it cannot overwrite the answer", async () => {
    const refreshed = card({ erpRefreshedAt: "2026-12-10T16:00:00.000Z" });
    const { options, queryClient, cardKey } = setup(
      vi.fn().mockResolvedValue(refreshed),
    );
    let finishFetch: (value: CustomerCard) => void = () => {};
    const staleFetch = queryClient.fetchQuery({
      queryKey: cardKey,
      queryFn: () =>
        new Promise<CustomerCard>((resolve) => {
          finishFetch = resolve;
        }),
    });
    staleFetch.catch(() => {});

    await new MutationObserver(queryClient, options).mutate();
    finishFetch(card({ erpRefreshedAt: "2026-12-10T10:00:00.000Z" }));
    await Promise.resolve();

    expect(queryClient.getQueryData(cardKey)).toEqual(refreshed);
  });

  it("keeps the current card when the refresh fails", async () => {
    const { options, queryClient, cardKey } = setup(
      vi.fn().mockRejectedValue(new Error("down")),
    );
    queryClient.setQueryData(cardKey, card());

    await expect(
      new MutationObserver(queryClient, options).mutate(),
    ).rejects.toThrow("down");

    expect(queryClient.getQueryData(cardKey)).toEqual(card());
  });

  it("does not retry a failed refresh", () => {
    const { options } = setup();

    expect(options.retry ?? 0).toBe(0);
  });

  it("updates the cache even when nothing observes the mutation any more", async () => {
    const refreshed = card({ erpRefreshedAt: "2026-12-10T16:00:00.000Z" });
    const { options, queryClient, cardKey } = setup(
      vi.fn().mockResolvedValue(refreshed),
    );
    const observer = new MutationObserver(queryClient, options);
    const pending = observer.mutate();

    // The person leaves the card: the observer is gone, the request is not.
    observer.reset();
    await pending;

    expect(queryClient.getQueryData(cardKey)).toEqual(refreshed);
  });
});
