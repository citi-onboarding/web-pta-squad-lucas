// Invented data. Payloads follow the provisional S2-01 backend contract, still
// under review.
export const customerId = "10000000-0000-4000-8000-000000000002";
// Same ID as the simulated seller session.
export const sellerId = "3f0c8a52-6d1e-4b7a-9c43-2a5e8f1b7d90";
// Explicit portfolio link used by the simulated API; it is not a payload field.
export const portfolio = { sellerId, customerIds: [customerId] };

export type CatalogProduct = {
  id: string;
  erpId: string;
  description: string;
  unit: string;
  listPriceCents: number;
};

export const soap: CatalogProduct = {
  id: "10000000-0000-4000-8000-000000000005",
  erpId: "P0042",
  description: "Sample Soap",
  unit: "UN",
  listPriceCents: 500,
};

export const detergent: CatalogProduct = {
  id: "10000000-0000-4000-8000-000000000006",
  erpId: "P0043",
  description: "Sample Detergent",
  unit: "UN",
  listPriceCents: 900,
};

export const sponge: CatalogProduct = {
  id: "10000000-0000-4000-8000-000000000007",
  erpId: "P0099",
  description: "Sample Sponge",
  unit: "CX",
  listPriceCents: 450,
};

export const bulkProducts: CatalogProduct[] = Array.from(
  { length: 50 },
  (_, index) => {
    const number = String(index + 1).padStart(2, "0");

    return {
      id: `50000000-0000-4000-8000-0000000000${number}`,
      erpId: `B00${number}`,
      description: `Bulk Item ${number}`,
      unit: "UN",
      listPriceCents: 100,
    };
  },
);

export const catalog = [soap, detergent, sponge, ...bulkProducts];

export type CreditDecision =
  | { kind: "allowed" }
  | {
      kind: "customer-not-active";
      customerStatus: "BLOCKED" | "INACTIVE" | "PROSPECT";
    }
  | { kind: "insufficient-credit"; excessCents: number };

// Plays the server's part for an active customer.
export function withCredit<
  T extends { totalCents: number; availableCreditCents: number },
>(draft: T) {
  const excessCents = draft.totalCents - draft.availableCreditCents;
  const creditDecision: CreditDecision =
    excessCents > 0
      ? { kind: "insufficient-credit", excessCents }
      : { kind: "allowed" };

  // Widened so that a simulated draft accepts any decision of the contract.
  return { ...draft, creditDecision: creditDecision as CreditDecision };
}

export function buildItem(
  product: CatalogProduct,
  quantity: number,
  unitPriceCents = product.listPriceCents,
) {
  return {
    id: product.id.replace(/^./, "4"),
    productId: product.id,
    product: {
      erpId: product.erpId,
      description: product.description,
      unit: product.unit,
      active: true,
    },
    quantity,
    unitPriceCents,
    subtotalCents: quantity * unitPriceCents,
  };
}

export function buildDraft(
  id: string,
  items: ReturnType<typeof buildItem>[],
  availableCreditCents = 1200,
) {
  return withCredit({
    id,
    customerId,
    sellerId,
    status: "DRAFT",
    // Opaque to the browser; submission sends it back unchanged.
    draftRevision: "rev-a1f3",
    customer: { id: customerId, erpId: "C0031", name: "Sample Customer" },
    createdAt: "2026-12-01T17:03:00Z",
    updatedAt: "2026-12-01T17:05:00Z",
    availableCreditCents,
    totalCents: items.reduce((sum, item) => sum + item.subtotalCents, 0),
    items,
  });
}

export const firstDraft = buildDraft("10000000-0000-4000-8000-000000000001", [
  buildItem(soap, 3),
]);

export const secondDraft = buildDraft("20000000-0000-4000-8000-000000000001", [
  buildItem(detergent, 7),
]);

export function summarize(draft: typeof firstDraft) {
  const { id, status, totalCents, updatedAt } = draft;

  return { id, customerId, status, totalCents, updatedAt };
}

// Applies a full item replacement: kept lines preserve their saved price, new
// lines take the list price, and omitted lines are removed.
export function replaceItems(
  draft: typeof firstDraft,
  items: { productId: string; quantity: number }[],
) {
  const lines = items.map(({ productId, quantity }) => {
    const saved = draft.items.find((item) => item.productId === productId);
    const product = catalog.find(({ id }) => id === productId);

    if (!product) {
      throw new Error(`Unknown product in replacement: ${productId}`);
    }

    return buildItem(product, quantity, saved?.unitPriceCents);
  });

  return withCredit({
    ...draft,
    items: lines,
    totalCents: lines.reduce((sum, item) => sum + item.subtotalCents, 0),
  });
}
