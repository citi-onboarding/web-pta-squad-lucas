// Change s2-02-web-customer-search, requirement "Credit usage bar".
// Real routes with a simulated API. Customers and amounts are invented.
import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { server } from "@/shared/testing/msw/server";
import { apiUrl } from "@/shared/testing/test-api-client";

import { handleSession, renderAt } from "./testing/router-harness";

const customerId = "00000000-0000-4000-8000-000000000001";

type Credit = {
  limitCents: number;
  openCents: number;
  overdueCents: number;
  availableCents: number;
};

function buildCard(credit: Credit) {
  return {
    id: customerId,
    erpId: "C0001",
    name: "Construtora Maracatu Ltda",
    cnpj: "61636375000137",
    city: "Recife",
    state: "PE",
    segment: "Construção",
    status: "ACTIVE",
    seller: null,
    erpSellerName: null,
    credit,
    overdueReceivables: [],
    erpRefreshedAt: "2026-12-10T15:30:00.000Z",
    newOrder: { allowed: true, reason: null },
    risk: null,
  };
}

async function showCard(credit: Credit) {
  server.use(
    http.get(apiUrl("api/v1/customers/:id"), () =>
      HttpResponse.json(buildCard(credit)),
    ),
  );
  handleSession("SELLER");
  renderAt(`/clientes/${customerId}`);

  await screen.findByRole("heading", {
    level: 1,
    name: "Construtora Maracatu Ltda",
  });
}

// Every regular expression character is read literally ("$" of "R$" too).
const escapeRegExp = (text: string) =>
  text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// The whole sentence. Currency is formatted with a non-breaking space, so
// any whitespace is accepted where the sentence has a space.
const spoken = (text: string) =>
  new RegExp(`^${escapeRegExp(text).replace(/ /g, "\\s")}$`);

const findBar = (description: string) =>
  screen.getByRole("img", { name: spoken(description) });

const queryAnyBar = () =>
  screen.queryByRole("img", { name: /do limite de crédito/ });

// The open part comes first, the overdue part second.
const partsOf = (bar: HTMLElement) =>
  Array.from(bar.children) as [HTMLElement, HTMLElement];

const widthOf = (part: HTMLElement) => Number.parseFloat(part.style.width);

describe("credit usage bar", () => {
  it("describes the committed share within the limit and draws each part's exact share", async () => {
    await showCard({
      limitCents: 1_000_000,
      openCents: 300_000,
      overdueCents: 200_000,
      availableCents: 500_000,
    });

    const bar = findBar(
      "50% do limite de crédito está comprometido: R$ 3.000,00 em aberto e R$ 2.000,00 vencido",
    );
    const [open, overdue] = partsOf(bar);

    expect(widthOf(open)).toBeCloseTo(30, 10);
    expect(widthOf(overdue)).toBeCloseTo(20, 10);
  });

  it("says 100% above the limit and fills the bar in proportion", async () => {
    await showCard({
      limitCents: 100_000,
      openCents: 80_000,
      overdueCents: 60_000,
      availableCents: -40_000,
    });

    const bar = findBar(
      "100% do limite de crédito está comprometido: R$ 800,00 em aberto e R$ 600,00 vencido",
    );
    const [open, overdue] = partsOf(bar);

    expect(widthOf(open)).toBeCloseTo(400 / 7, 10);
    expect(widthOf(overdue)).toBeCloseTo(300 / 7, 10);
  });

  it("has a legend in words, with its color swatches hidden from screen readers", async () => {
    await showCard({
      limitCents: 1_000_000,
      openCents: 300_000,
      overdueCents: 200_000,
      availableCents: 500_000,
    });

    const bar = findBar(
      "50% do limite de crédito está comprometido: R$ 3.000,00 em aberto e R$ 2.000,00 vencido",
    );
    const area = within(bar.parentElement as HTMLElement);

    for (const label of ["Em aberto", "Vencido", "Crédito disponível"]) {
      const item = area.getByText(label);

      expect(item).toBeVisible();
      expect(item.querySelector('[aria-hidden="true"]')).not.toBeNull();
    }
  });

  it("guard: shows no bar when the limit is 0", async () => {
    await showCard({
      limitCents: 0,
      openCents: 0,
      overdueCents: 50_000,
      availableCents: -50_000,
    });

    expect(
      screen.getByRole("heading", { name: "Situação de crédito" }),
    ).toBeVisible();
    expect(queryAnyBar()).not.toBeInTheDocument();
    expect(screen.getByText("Sem limite de crédito cadastrado.")).toBeVisible();
  });

  it("keeps a small nonzero open amount at least 4 px wide", async () => {
    await showCard({
      limitCents: 4_700_000,
      openCents: 37_779,
      overdueCents: 1_050_415,
      availableCents: 3_611_806,
    });

    const bar = findBar(
      "23% do limite de crédito está comprometido: R$ 377,79 em aberto e R$ 10.504,15 vencido",
    );
    const [open] = partsOf(bar);

    expect(open.style.minWidth).toBe("4px");
  });

  it("gives no minimum width to a zero open amount", async () => {
    await showCard({
      limitCents: 1_000_000,
      openCents: 0,
      overdueCents: 200_000,
      availableCents: 800_000,
    });

    const bar = findBar(
      "20% do limite de crédito está comprometido: R$ 0,00 em aberto e R$ 2.000,00 vencido",
    );
    const [open] = partsOf(bar);

    expect(open.style.minWidth).toBe("");
    expect(widthOf(open)).toBe(0);
  });
});

describe("visible usage percentage", () => {
  function expectShown(text: string) {
    const summary = screen.getByText(text);

    expect(summary).toBeVisible();
    expect(summary.closest('[aria-hidden="true"]')).toBeNull();
  }

  it.each([
    ["within the limit", 4_700_000, 37_779, 1_050_415, "23"],
    ["above the limit", 100_000, 80_000, 60_000, "100"],
    ["without debts", 1_000_000, 0, 0, "0"],
  ])(
    "is written %s",
    async (_case, limitCents, openCents, overdueCents, percent) => {
      await showCard({
        limitCents,
        openCents,
        overdueCents,
        availableCents: limitCents - openCents - overdueCents,
      });

      expectShown(`${percent}% do limite comprometido`);
    },
  );

  it("guard: is not written when the limit is 0", async () => {
    await showCard({
      limitCents: 0,
      openCents: 0,
      overdueCents: 50_000,
      availableCents: -50_000,
    });

    expect(
      screen.queryByText(/do limite comprometido/),
    ).not.toBeInTheDocument();
  });
});
