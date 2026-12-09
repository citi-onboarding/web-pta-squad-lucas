// Synthetic data shaped as `orderProposal` in the backend design D6
// (change s3-02-triage-order-draft). `lineIndex` and `lineIndexes` are zero-based.
import type { OrderProposal } from "../types/triage";

type ProposalLine = OrderProposal["lines"][number];
type Candidate = ProposalLine["candidates"][number];
type Item = OrderProposal["items"][number];
type Check = OrderProposal["customerChecks"][number];

export function asWritten(
  overrides: Partial<ProposalLine["asWritten"]> = {},
): ProposalLine["asWritten"] {
  return {
    code: null,
    description: "Product as written",
    quantity: "10",
    unit: "UN",
    unitPrice: null,
    excerpt: "10 UN Product as written",
    ...overrides,
  };
}

export function candidate(
  productCode: string,
  overrides: Partial<Candidate> = {},
): Candidate {
  return {
    productId: `product-${productCode}`,
    erpId: productCode,
    description: `Description of ${productCode}`,
    unit: "UN",
    listPriceCents: 1890,
    active: true,
    unitMatches: true,
    ...overrides,
  };
}

export function line(overrides: Partial<ProposalLine> = {}): ProposalLine {
  return {
    asWritten: asWritten(),
    status: "linked",
    quantity: 10,
    printedUnitPriceCents: null,
    priceDiffers: false,
    candidates: [candidate("P00001")],
    ...overrides,
  };
}

export function item(
  productCode: string,
  quantity: number,
  lineIndexes: number[],
  overrides: Partial<Item> = {},
): Item {
  const listPriceCents = 1890;

  return {
    productId: `product-${productCode}`,
    erpId: productCode,
    description: `Description of ${productCode}`,
    unit: "UN",
    quantity,
    listPriceCents,
    subtotalCents: quantity * listPriceCents,
    lineIndexes,
    needsSumConfirmation: lineIndexes.length > 1,
    ...overrides,
  };
}

export function customerCheck(
  customerId: string,
  overrides: Partial<Check> = {},
): Check {
  return {
    customerId,
    status: "ACTIVE",
    availableCreditCents: 1_000_000,
    overdueCount: 0,
    overdueTotalCents: 0,
    ...overrides,
  };
}

export function proposal(
  overrides: Partial<OrderProposal> = {},
): OrderProposal {
  return {
    lines: [],
    items: [],
    proposedTotalCents: 0,
    customerChecks: [customerCheck("00000000-0000-4000-8000-000000000001")],
    alerts: [],
    ...overrides,
  };
}

// São Francisco: one product written on lines 3 and 5 (indexes 2 and 4),
// plus a linked line, a cable in meters (Timbaúba) and a line to choose.
export const orderProposal: OrderProposal = proposal({
  lines: [
    line({
      asWritten: asWritten({
        code: "P00014",
        quantity: "50",
        unitPrice: "R$ 18,90",
      }),
      quantity: 50,
      printedUnitPriceCents: 1890,
      candidates: [candidate("P00014")],
    }),
    line({
      asWritten: asWritten({
        description: "Cabo flexível 2,5mm",
        quantity: "30",
        unit: "metros",
      }),
      status: "unit_mismatch",
      quantity: null,
      candidates: [candidate("P00020", { unit: "RL", unitMatches: false })],
    }),
    line({ quantity: 60, candidates: [candidate("P00047")] }),
    line({
      status: "needs_choice",
      quantity: 5,
      candidates: [candidate("P00050"), candidate("P00051")],
    }),
    line({ quantity: 40, candidates: [candidate("P00047")] }),
  ],
  items: [item("P00014", 50, [0]), item("P00047", 100, [2, 4])],
  proposedTotalCents: 50 * 1890 + 100 * 1890,
  alerts: [],
});

// An order that can be opened: one linked line and one cable in meters left out.
export const openableProposal: OrderProposal = proposal({
  lines: [
    line({
      asWritten: asWritten({
        code: "P00014",
        quantity: "50",
        excerpt: "50 UN P00014",
      }),
      quantity: 50,
      candidates: [candidate("P00014")],
    }),
    line({
      asWritten: asWritten({
        description: "Cabo flexível 2,5mm",
        quantity: "30",
        unit: "metros",
        excerpt: "30 metros cabo flexível 2,5mm",
      }),
      status: "unit_mismatch",
      quantity: null,
      candidates: [candidate("P00020", { unit: "RL", unitMatches: false })],
    }),
  ],
  items: [item("P00014", 50, [0])],
  proposedTotalCents: 50 * 1890,
});

export const openableRequestItems = [
  { productId: "product-P00014", quantity: 50 },
];

export const openablePendingLines = [
  {
    lineNumber: 2,
    excerpt: "30 metros cabo flexível 2,5mm",
    quantity: "30",
    unit: "metros",
    status: "unit_mismatch",
  },
];
