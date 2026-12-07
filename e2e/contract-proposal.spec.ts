import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

// Simulated API and fake documents: these tests prove nothing about cookies,
// CORS, the real multipart handling or the backend.

// The default headless shell has no PDF viewer; the full build has one.
test.use({ channel: "chromium" });

const HEADING = "Proposta de cadastro do contrato";
const SEARCH = "Buscar cliente por nome, código ou CNPJ";
const DIALOG = "Descartar as alterações do contrato?";

const long = (word: string) => word.repeat(12);
const uuid = (index: number) =>
  `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`;

const customer = (index: number, name: string) => ({
  id: uuid(index),
  erpId: `C${String(index).padStart(4, "0")}`,
  name,
  cnpj: "12345678000195",
});

const options = [
  customer(1, `Construções Fictícias ${long("Agreste")} Ltda`),
  customer(2, "Construções Fictícias Dois S.A."),
];

// Long and unbroken texts, warnings, and amendments, to stress the layout.
const proposal = {
  asWritten: {
    number: "CF-2025-019",
    customerName: long("CONSTRUCOES"),
    customerCnpj: "12.345.678/0001-95",
    signingDate: `Recife, 10 de dezembro de 2025. ${long("assinatura")}`,
    start: null,
    end: null,
    term: "12 (doze) meses, contados da data de sua assinatura",
    noticePeriod: "15 (quinze) dias",
    renewal: long("renovação-"),
    paymentTerms: `boleto bancário em 28 dias ${long("faturamento")}`,
    minMonthlyVolume: "R$ 35.000,00 (trinta e cinco mil reais)",
    statesAutomaticRenewal: false,
    amendments: [1, 2, 3].map(() => ({
      signingDate: long("novembro-"),
      end: "15 de maio de 2027",
      minMonthlyVolume: "R$ 55.000,00 (cinquenta e cinco mil reais)",
    })),
  },
  proposed: {
    number: "CF-2025-019",
    customer: { outcome: "needs_choice", match: null, options },
    startDate: "2025-12-10",
    endDate: "2026-12-09",
    noticeDays: 15,
    noticeDeadline: "2026-11-24",
    autoRenew: false,
    hasAmendment: true,
    paymentTerms: `Boleto em 28 dias ${long("faturamento")}`,
    minVolumeCents: 3_500_000,
  },
  warnings: [
    { code: "start_date_from_signing", field: "startDate" },
    { code: "end_date_from_term", field: "endDate" },
    { code: "amendment_applied", field: "minVolumeCents" },
    { code: "amendment_order_uncertain", field: null },
  ],
};

const confirmedProposal = {
  ...proposal,
  proposed: {
    ...proposal.proposed,
    customer: { outcome: "confirmed", match: options[1], options: [] },
  },
};

const triageResult = (contractProposal: unknown) => ({
  classification: "contract",
  reason: "The fake document is a supply contract.",
  customer: { outcome: "not_found", match: null, options: [] },
  notes: [],
  steps: [{ kind: "read", description: "Read the fake document." }],
  contractProposal,
});

const searched = {
  ...customer(7, "Cliente Pesquisado Sete"),
  status: "ACTIVE",
};

const registered = {
  id: uuid(90),
  number: "CF-2025-019",
  customer: { code: searched.erpId, name: searched.name },
  endDate: "2026-12-10",
  noticeDays: 15,
  noticeDeadline: "2026-11-25",
  autoRenew: false,
  hasAmendment: true,
  status: { kind: "NOTIFY_BY" },
  daysUntilDeadline: 2,
};

// A real one-page PDF, so that the browser's viewer can open it.
function fakePdf() {
  const name = `${"contrato-ficticio-com-nome-muito-longo-".repeat(4)}.pdf`;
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

  return { name, mimeType: "application/pdf", buffer: Buffer.from(body) };
}

async function mockApi(
  page: Page,
  {
    role = "MANAGER",
    contractProposal = proposal as unknown,
  }: { role?: "MANAGER" | "SELLER"; contractProposal?: unknown } = {},
) {
  const registrations: unknown[] = [];

  await page.route("**/api/v1/**", async (route) => {
    const request = route.request();
    const { pathname } = new URL(request.url());
    const headers = {
      "access-control-allow-origin": new URL(page.url()).origin,
      "access-control-allow-credentials": "true",
      "access-control-allow-headers": "content-type",
    };
    const answer = (json: unknown, status = 200) =>
      route.fulfill({ status, headers, json });

    if (pathname.endsWith("/auth/me")) {
      await answer({
        id: uuid(80),
        name: "Test User",
        email: "user@example.com",
        role,
        erpSellerName: role === "SELLER" ? "TEST SELLER" : null,
      });
    } else if (pathname.endsWith("/sync/status")) {
      await answer({
        lastSuccessfulSyncAt: "2026-11-27T17:05:00.000Z",
        running: false,
        erpAvailable: true,
      });
    } else if (pathname.endsWith("/api/v1/triage")) {
      await answer(triageResult(contractProposal));
    } else if (pathname.endsWith("/api/v1/customers")) {
      await answer({ customers: [searched] });
    } else if (
      pathname.endsWith("/api/v1/contracts") &&
      request.method() === "POST"
    ) {
      registrations.push(request.postDataJSON());
      await answer(registered, 201);
    } else {
      await answer({ status: 404 }, 404);
    }
  });

  return registrations;
}

const fileInput = (page: Page) => page.getByLabel("Arquivo PDF");
const field = (page: Page, name: string) =>
  page.getByRole("textbox", { name, exact: true });
const save = (page: Page) =>
  page.getByRole("button", { name: "Salvar contrato" });
const radio = (page: Page, name: string) =>
  page.getByRole("radio", { name: new RegExp(name) });
const confirmation = (page: Page) =>
  page.getByRole("heading", { name: "Contrato cadastrado" });
const section = (page: Page) => page.getByRole("region", { name: HEADING });

// The browser's PDF viewer may take the focus while it loads, so the keyboard
// steps start only once it has the document.
async function waitForViewer(page: Page) {
  await expect
    .poll(() =>
      Promise.all(
        page
          .frames()
          .slice(1)
          .map((frame) =>
            frame.evaluate(() => document.contentType).catch(() => ""),
          ),
      ),
    )
    .toContain("application/pdf");
}

async function openTriage(page: Page) {
  await page.goto("/triagem");
  await expect(fileInput(page)).toBeVisible({ timeout: 5_000 });
}

async function triage(page: Page) {
  await openTriage(page);
  await fileInput(page).setInputFiles(fakePdf());
  await waitForViewer(page);
  await page.getByRole("button", { name: "Enviar para triagem" }).click();
  await expect(section(page)).toBeVisible();
}

async function tabTo(page: Page, target: Locator, key = "Tab") {
  for (let turn = 0; turn < 60; turn++) {
    await page.keyboard.press(key);
    if (await target.evaluate((node) => node === document.activeElement)) {
      return;
    }
  }
  throw new Error(`${key} did not reach ${String(target)}.`);
}

// The focused control has the 2 px outline in the text color (design D16).
async function expectVisibleFocus(target: Locator) {
  await expect(target).toBeFocused();
  const text = await target
    .page()
    .evaluate(() => getComputedStyle(document.body).color);

  await expect(target).toHaveCSS("outline-style", "solid");
  await expect(target).toHaveCSS("outline-width", "2px");
  await expect(target).toHaveCSS("outline-color", text);
}

async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    // Leaves out what is inside the viewer; the frame itself is still checked.
    .exclude(["iframe", "*"])
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();

  expect(violations).toEqual([]);
}

async function expectNoHorizontalScroll(page: Page) {
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    ),
  ).toBeLessThanOrEqual(0);
}

test("registers a contract with the keyboard only", async ({ page }) => {
  const registrations = await mockApi(page);
  await openTriage(page);

  // Registered early: Playwright turns file chooser interception on without
  // waiting for it, so a listener added right before Enter can be too late.
  const chooser = page.waitForEvent("filechooser");
  chooser.catch(() => {});
  await tabTo(page, fileInput(page));
  await page.keyboard.press("Enter");
  await (await chooser).setFiles(fakePdf());
  await waitForViewer(page);
  await tabTo(page, page.getByRole("button", { name: "Enviar para triagem" }));
  await page.keyboard.press("Enter");
  await expect(section(page)).toBeVisible();

  await tabTo(page, field(page, "Número do contrato"));
  await expectVisibleFocus(field(page, "Número do contrato"));

  await tabTo(page, radio(page, "Agreste"));
  await expectVisibleFocus(radio(page, "Agreste"));
  await page.keyboard.press("Space");
  await expect(radio(page, "Agreste")).toBeChecked();
  await page.keyboard.press("ArrowDown");
  await expect(radio(page, "Fictícias Dois")).toBeChecked();

  const search = page.getByRole("searchbox", { name: SEARCH });
  await tabTo(page, search);
  await expectVisibleFocus(search);
  await page.keyboard.type("Pesquisado");
  await page.keyboard.press("Enter");
  await expect(radio(page, "Pesquisado Sete")).toBeVisible();
  // The results are the next stop after the search, even with a choice made.
  await page.keyboard.press("Tab");
  await expectVisibleFocus(radio(page, "Pesquisado Sete"));
  await page.keyboard.press("Space");
  await expect(radio(page, "Pesquisado Sete")).toBeChecked();

  const endDate = field(page, "Fim da vigência");
  await tabTo(page, endDate);
  await expectVisibleFocus(endDate);
  await page.keyboard.press("Control+a");
  await page.keyboard.type("10/12/2026");

  const renewal = page.getByRole("checkbox", { name: "Renovação automática" });
  await tabTo(page, renewal);
  await expectVisibleFocus(renewal);
  await page.keyboard.press("Space");
  await page.keyboard.press("Space");

  const terms = field(page, "Condições de pagamento");
  await tabTo(page, terms);
  await expectVisibleFocus(terms);

  await tabTo(page, save(page));
  await expectVisibleFocus(save(page));
  await page.keyboard.press("Enter");

  await expectVisibleFocus(confirmation(page));
  expect(registrations).toEqual([
    expect.objectContaining({
      customerId: searched.id,
      endDate: "2026-12-10",
      autoRenew: false,
    }),
  ]);
  const link = page.getByRole("link", { name: "Ver em Contratos e avisos" });
  await tabTo(page, link);
  await expectVisibleFocus(link);
});

test("operates the unsaved-changes dialog with the keyboard", async ({
  page,
}) => {
  await mockApi(page);
  await triage(page);
  const number = field(page, "Número do contrato");
  await number.focus();
  await page.keyboard.type("-X");
  const menu = page
    .getByRole("navigation")
    .getByRole("link", { name: "Contratos e avisos" });
  const dialog = page.getByRole("dialog", { name: DIALOG });
  const keep = dialog.getByRole("button", { name: "Continuar editando" });
  const discard = dialog.getByRole("button", { name: "Descartar alterações" });

  await menu.focus();
  await page.keyboard.press("Enter");
  await expectVisibleFocus(keep);
  await page.keyboard.press("Escape");

  await expect(dialog).toHaveCount(0);
  await expect(menu).toBeFocused();
  await expect(number).toHaveValue("CF-2025-019-X");

  await page.keyboard.press("Enter");
  await expect(keep).toBeFocused();
  await page.keyboard.press("Tab");
  await expectVisibleFocus(discard);
  await page.keyboard.press("Enter");

  await expect(page).toHaveURL(/\/contratos$/);
});

test("asks before reloading only with changes", async ({ page }) => {
  await mockApi(page);
  await triage(page);
  const number = field(page, "Número do contrato");
  await number.focus();
  await page.keyboard.type("-X");

  const asked = page.waitForEvent("dialog");
  await page.evaluate(() => setTimeout(() => location.reload()));
  const dialog = await asked;
  expect(dialog.type()).toBe("beforeunload");
  await dialog.dismiss();
  await expect(number).toHaveValue("CF-2025-019-X");

  await number.fill("CF-2025-019");
  await expect(number).toHaveValue("CF-2025-019");
  const dialogs: string[] = [];
  page.on("dialog", (late) => {
    dialogs.push(late.type());
    void late.accept();
  });
  await page.reload();

  await expect(fileInput(page)).toBeVisible();
  await expect(section(page)).toHaveCount(0);
  expect(dialogs).toEqual([]);
});

for (const width of [1040, 375]) {
  test(`shows the manager's form without violation or overflow at ${width} px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 812 });
    await mockApi(page);
    await triage(page);
    await page.getByRole("searchbox", { name: SEARCH }).fill("Pesquisado");
    await expect(radio(page, "Pesquisado Sete")).toBeVisible();

    await expectNoHorizontalScroll(page);
    await expectAccessible(page);

    const proposalBox = (await section(page).boundingBox())!;
    const documentBox = (await page
      .getByRole("region", { name: "Documento enviado" })
      .boundingBox())!;

    if (width === 1040) {
      expect(proposalBox.x + proposalBox.width).toBeLessThanOrEqual(
        documentBox.x,
      );
    } else {
      expect(proposalBox.y + proposalBox.height).toBeLessThanOrEqual(
        documentBox.y,
      );
    }

    // With errors.
    await field(page, "Número do contrato").fill("");
    await field(page, "Fim da vigência").fill("30/02/2027");
    await save(page).click();
    await expect(page.getByText("Esta data não existe.")).toBeVisible();
    await expectNoHorizontalScroll(page);
    await expectAccessible(page);

    // The dialog.
    await page.getByRole("button", { name: "Enviar para triagem" }).click();
    await expect(page.getByRole("dialog", { name: DIALOG })).toBeVisible();
    await expectNoHorizontalScroll(page);
    await expectAccessible(page);
    await page.getByRole("button", { name: "Continuar editando" }).click();

    // The confirmation.
    await field(page, "Número do contrato").fill("CF-2025-019");
    await field(page, "Fim da vigência").fill("10/12/2026");
    await radio(page, "Fictícias Dois").check();
    await save(page).click();
    await expect(confirmation(page)).toBeVisible();
    await expectNoHorizontalScroll(page);
    await expectAccessible(page);
  });

  test(`shows the seller's proposal without violation or overflow at ${width} px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 812 });
    await mockApi(page, { role: "SELLER" });
    await triage(page);

    await expect(save(page)).toHaveCount(0);
    await expectNoHorizontalScroll(page);
    await expectAccessible(page);
  });
}

test("keeps a confirmed customer's search reachable by Tab", async ({
  page,
}) => {
  await mockApi(page, { contractProposal: confirmedProposal });
  await triage(page);
  const search = page.getByRole("searchbox", { name: SEARCH });
  await search.focus();
  await page.keyboard.type("Pesquisado");
  await page.keyboard.press("Enter");
  await expect(radio(page, "Pesquisado Sete")).toBeVisible();

  await page.keyboard.press("Tab");

  await expect(radio(page, "Pesquisado Sete")).toBeFocused();
});
