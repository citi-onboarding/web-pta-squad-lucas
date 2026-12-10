import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

import {
  customerCheck,
  openableProposal,
  openableRequestItems,
} from "../src/features/document-triage/__tests__/order-fixtures";
import { buildDraft } from "../src/features/orders/__tests__/fixtures";
import { snapshot } from "../src/features/orders/__tests__/send-fixtures";
import {
  appearances,
  chooseAppearance,
  expectAppearance,
} from "./support/appearance";
import { waitForSettledAnimations } from "./support/settled-animations";

// Simulated API and a fake document: this proves nothing about cookies, CORS,
// the real multipart handling, or the backend.

// The default headless shell has no PDF viewer; the full build has one.
test.use({ channel: "chromium" });

const ORDER_ID = "40000000-0000-4000-8000-000000000001";
const REASON = "The fake document lists items and quantities to buy.";

const customer = {
  id: "00000000-0000-4000-8000-000000000001",
  erpId: "C-001",
  name: "Cliente Fictício Um",
  cnpj: "12345678000195",
};

const result = {
  classification: "order",
  reason: REASON,
  customer: { outcome: "confirmed", match: customer, options: [] },
  notes: [],
  steps: [{ kind: "conclusion", description: "Classified as an order." }],
  // The merged backend answers both proposals (S3-04 and S3-02).
  contractProposal: null,
  orderProposal: openableProposal,
};

function fakePdf() {
  const objects = [
    "<</Type/Catalog/Pages 2 0 R>>",
    "<</Type/Pages/Kids[3 0 R]/Count 1>>",
    "<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>",
  ];
  let body = "%PDF-1.4\n";
  const offsets = objects.map((object, index) => {
    const offset = body.length;
    body += `${index + 1} 0 obj${object}endobj\n`;

    return `${String(offset).padStart(10, "0")} 00000 n \n`;
  });
  const xref = body.length;
  body += `xref\n0 4\n0000000000 65535 f \n${offsets.join("")}`;
  body += `trailer<</Size 4/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`;

  return {
    name: "pedido-ficticio.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from(body),
  };
}

async function mockApi(page: Page, triageAnswer: unknown = result) {
  const api = {
    creations: [] as unknown[],
    replacements: [] as unknown[],
    sends: [] as string[],
  };

  await page.route("**/api/v1/**", async (route) => {
    const request = route.request();
    const { pathname } = new URL(request.url());
    const headers = {
      "access-control-allow-origin": new URL(page.url()).origin,
      "access-control-allow-credentials": "true",
      "access-control-allow-headers": "content-type",
      "access-control-allow-methods": "GET, POST, PUT",
    };
    const answer = (json: unknown, status = 200) =>
      route.fulfill({ json, status, headers });

    if (request.method() === "OPTIONS") {
      return route.fulfill({ status: 204, headers });
    }

    if (pathname.endsWith("/auth/me")) {
      return answer({
        id: "3f0c8a52-6d1e-4b7a-9c43-2a5e8f1b7d90",
        name: "Test User",
        email: "user@example.com",
        role: "SELLER",
        erpSellerName: "TEST SELLER",
      });
    }

    if (pathname.endsWith("/sync/status")) {
      return answer({
        lastSuccessfulSyncAt: "2026-11-27T17:05:00.000Z",
        running: false,
        erpAvailable: true,
      });
    }

    // The builder only reads the submission state; sending would be a POST.
    if (pathname.endsWith("/send")) {
      if (request.method() !== "GET") api.sends.push(pathname);

      return answer(snapshot({ orderId: ORDER_ID }));
    }

    if (pathname.endsWith("/triage")) return answer(triageAnswer);

    if (pathname.endsWith("/products")) return answer({ products: [] });

    if (pathname.endsWith("/api/v1/orders") && request.method() === "POST") {
      api.creations.push(request.postDataJSON());

      return answer({ id: ORDER_ID }, 201);
    }

    if (pathname.endsWith(`/orders/${ORDER_ID}/items`)) {
      api.replacements.push(request.postDataJSON());

      return answer(buildDraft(ORDER_ID, []));
    }

    if (pathname.endsWith(`/orders/${ORDER_ID}`)) {
      return answer(buildDraft(ORDER_ID, []));
    }

    return answer({ status: 404 }, 404);
  });

  return api;
}

// Reads the page at rest: the order draft enters like the contract proposal.
async function expectAccessible(page: Page) {
  await waitForSettledAnimations(page);
  const { violations } = await new AxeBuilder({ page })
    // Leaves out what is inside the viewer; the frame itself is still checked.
    .exclude(["iframe", "*"])
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();

  expect(violations).toEqual([]);
}

test("goes from the PDF to the review and to the builder, and the PDF lines are gone after a reload", async ({
  page,
}) => {
  const api = await mockApi(page);
  await page.goto("/triagem");

  await page.getByLabel("Arquivo PDF").setInputFiles(fakePdf());
  await page.getByRole("button", { name: "Enviar para triagem" }).click();

  const review = page.getByRole("region", { name: "Rascunho do pedido" });
  await expect(review).toBeVisible();
  await expect(review).toContainText("Ligado ao catálogo");
  await expect(review).toContainText("Unidade diferente");
  await expectAccessible(page);

  const open = page.getByRole("button", { name: "Abrir na montagem" });
  await expect(open).toBeEnabled();
  await open.click();

  await expect(page.getByRole("button", { name: "Abrindo…" })).toBeDisabled();
  await expect(page).toHaveURL(`/pedidos/${ORDER_ID}/editar`);

  const pending = page.getByRole("region", {
    name: "Itens do PDF para incluir",
  });
  await expect(pending).toBeVisible();
  await expect(pending).toContainText("Linha 2");
  await expect(pending).toContainText("Unidade diferente");
  await expectAccessible(page);

  expect(api.creations).toEqual([
    {
      draftId: expect.any(String),
      customerId: "00000000-0000-4000-8000-000000000001",
    },
  ]);
  expect(api.replacements).toEqual([{ items: openableRequestItems }]);

  await page.reload();

  await expect(page).toHaveURL(`/pedidos/${ORDER_ID}/editar`);
  await expect(
    page.getByRole("region", { name: "Itens do PDF para incluir" }),
  ).toHaveCount(0);
  expect(api.sends).toEqual([]);
});

// Spec: "Order draft layout" (redesign-triage-order-proposal).
const second = {
  id: "00000000-0000-4000-8000-000000000002",
  erpId: "C-002",
  name: "Cliente Fictício Dois",
  cnpj: "11222333000181",
};

const choosingResult = {
  ...result,
  customer: {
    outcome: "needs_choice",
    match: null,
    options: [customer, second],
  },
  orderProposal: {
    ...openableProposal,
    customerChecks: [customerCheck(customer.id), customerCheck(second.id)],
  },
};

for (const appearance of appearances) {
  test(`shows the order draft in the proposal layout, accessible in the ${appearance} appearance`, async ({
    page,
  }) => {
    await chooseAppearance(page, appearance);
    await mockApi(page, choosingResult);
    await page.goto("/triagem");

    await page.getByLabel("Arquivo PDF").setInputFiles(fakePdf());
    await page.getByRole("button", { name: "Enviar para triagem" }).click();

    const review = page.getByRole("region", { name: "Rascunho do pedido" });
    await expect(review).toBeVisible();
    await expect(
      review.getByRole("heading", { level: 2, name: "Rascunho do pedido" }),
    ).toBeVisible();
    await expect(review.getByText("Cliente a escolher")).toBeVisible();
    await expect(review.getByText("Escolha o cliente.")).toBeVisible();
    await expect(
      review.getByRole("button", { name: "Abrir na montagem" }),
    ).toBeDisabled();
    await expect(page.getByText("Justificativa", { exact: true })).toHaveCount(
      0,
    );

    await expectAppearance(page, appearance);
    await expectAccessible(page);

    await review
      .getByRole("group", { name: "Escolha o cliente" })
      .getByRole("radio")
      .first()
      .check();

    await expect(
      review.getByText("1 de 2 linhas ligadas ao catálogo"),
    ).toBeVisible();
    await expect(
      review.getByRole("button", { name: "Abrir na montagem" }),
    ).toBeEnabled();
    await expectAccessible(page);
  });
}

test("keeps the order draft within a phone screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockApi(page);
  await page.goto("/triagem");

  await page.getByLabel("Arquivo PDF").setInputFiles(fakePdf());
  await page.getByRole("button", { name: "Enviar para triagem" }).click();
  await expect(
    page.getByRole("region", { name: "Rascunho do pedido" }),
  ).toBeVisible();

  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth <=
        document.documentElement.clientWidth,
    ),
  ).toBe(true);
});
