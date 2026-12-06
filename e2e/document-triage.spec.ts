import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

// Simulated API and fake documents: these tests prove nothing about cookies,
// CORS, the real multipart handling or the backend.

// The default headless shell has no PDF viewer; the full build has one.
test.use({ channel: "chromium" });

const PATH = "/triagem";
const UNSUPPORTED =
  "Este navegador não consegue mostrar o PDF aqui. Abra o arquivo no seu dispositivo para conferir.";
const NOTICE = "A escolha vale apenas nesta tela e não foi salva.";
const REASON = "The fake document lists items and quantities to buy.";
const FAILURE = "Não foi possível concluir a triagem. Tente novamente.";

const customers = [
  {
    id: "customer-1",
    erpId: "C-001",
    name: "Comercial Exemplo de Materiais Elétricos e Hidráulicos do Agreste Ltda",
    cnpj: "12345678000195",
  },
  {
    id: "customer-2",
    erpId: "C-002",
    name: "Cliente Fictício Dois",
    cnpj: "11222333000181",
  },
];

const result = {
  classification: "order",
  reason: REASON,
  customer: { outcome: "needs_choice", match: null, options: customers },
  notes: [`Fake note with a very long unbroken code ${"A1B2C3D4".repeat(12)}`],
  steps: [
    { kind: "read", description: "Read the fake document." },
    { kind: "query", description: `Searched ${"customer-name-".repeat(8)}` },
    { kind: "conclusion", description: "Classified as an order." },
  ],
  contractProposal: null,
};

function fakePdf(name = "pedido-ficticio.pdf") {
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
  { status = 200, wait }: { status?: number; wait?: Promise<void> } = {},
) {
  const triageRequests: Record<string, string>[] = [];

  await page.route("**/api/v1/**", async (route) => {
    const url = route.request().url();
    const headers = {
      "access-control-allow-origin": new URL(page.url()).origin,
      "access-control-allow-credentials": "true",
      "access-control-allow-headers": "content-type",
    };

    if (url.endsWith("/auth/me")) {
      await route.fulfill({
        headers,
        json: {
          id: "3f0c8a52-6d1e-4b7a-9c43-2a5e8f1b7d90",
          name: "Test User",
          email: "user@example.com",
          role: "SELLER",
          erpSellerName: "TEST SELLER",
        },
      });
    } else if (url.endsWith("/sync/status")) {
      await route.fulfill({
        headers,
        json: {
          lastSuccessfulSyncAt: "2026-11-27T17:05:00.000Z",
          running: false,
          erpAvailable: true,
        },
      });
    } else if (url.endsWith("/api/v1/triage")) {
      triageRequests.push(route.request().headers());
      await wait;
      await route.fulfill(
        status === 200
          ? { headers, json: result }
          : { status, headers, json: { status, detail: "SERVER DETAIL" } },
      );
    } else {
      await route.fulfill({ status: 404, headers, json: { status: 404 } });
    }
  });

  return triageRequests;
}

const fileInput = (page: Page) => page.getByLabel("Arquivo PDF");
const sendButton = (page: Page) =>
  page.getByRole("button", { name: "Enviar para triagem" });
const documentRegion = (page: Page) =>
  page.getByRole("region", { name: "Documento enviado" });
const viewer = (page: Page) => documentRegion(page).locator("iframe");
const options = (page: Page) =>
  page.getByRole("group", { name: "Escolha o cliente" }).getByRole("radio");
const chosen = (page: Page) =>
  page.getByRole("status").filter({ hasText: "Cliente escolhido" });

async function openTriage(page: Page) {
  await page.goto(PATH);
  await expect(
    page.getByRole("heading", { level: 1, name: "Triagem de documentos" }),
  ).toBeVisible({ timeout: 5_000 });
  await expect(fileInput(page)).toBeVisible({ timeout: 5_000 });
}

async function chooseAndSend(page: Page, name?: string) {
  await fileInput(page).setInputFiles(fakePdf(name));
  await sendButton(page).click();
}

async function expectAccessible(page: Page) {
  const { violations, passes } = await new AxeBuilder({ page })
    // Leaves out what is inside the viewer; the frame itself is still checked.
    .exclude(["iframe", "*"])
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();

  expect(violations).toEqual([]);

  return passes.map(({ id }) => id);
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

// Every part of the result column, from the document type to the last step.
function resultParts(page: Page) {
  const heading = (name: string) =>
    page.getByRole("heading", { level: 2, name, exact: true });
  const item = (text: string) =>
    page.getByRole("listitem").filter({ hasText: text });

  return {
    "type heading": heading("Tipo de documento"),
    type: page.getByText("Pedido", { exact: true }),
    reason: page.getByText(REASON),
    "customer heading": heading("Cliente"),
    "customer options": page.getByRole("group", { name: "Escolha o cliente" }),
    "chosen customer": chosen(page),
    "notes heading": heading("Observações"),
    note: item(result.notes[0]!),
    "steps heading": heading("Passo a passo"),
    ...Object.fromEntries(
      result.steps.map((step) => [`${step.kind} step`, item(step.description)]),
    ),
  };
}

// The area a part really takes, including text that overflows its element.
async function drawnArea(part: Locator) {
  await expect(part).toBeVisible();

  return part.evaluate((node) => {
    const contents = document.createRange();
    contents.selectNodeContents(node);
    const rects = [
      node.getBoundingClientRect(),
      contents.getBoundingClientRect(),
    ];

    return {
      left: Math.min(...rects.map((rect) => rect.left)),
      right: Math.max(...rects.map((rect) => rect.right)),
      top: Math.min(...rects.map((rect) => rect.top)),
      bottom: Math.max(...rects.map((rect) => rect.bottom)),
    };
  });
}

test("shows a successful triage beside the document", async ({ page }) => {
  const requests = await mockApi(page);
  await openTriage(page);

  await chooseAndSend(page);

  await expect(page.getByText(REASON)).toBeVisible();
  await expect(page.getByText("Pedido", { exact: true })).toBeVisible();
  await expect(options(page)).toHaveCount(2);
  await expect(page.getByText("Read the fake document.")).toBeVisible();
  await expect(viewer(page)).toHaveAttribute("src", /^blob:/);
  expect(requests).toHaveLength(1);
  expect(requests[0]?.["content-type"]).toMatch(
    /^multipart\/form-data; boundary=/,
  );
});

test("announces a failed triage, keeps the document and allows a retry", async ({
  page,
}) => {
  const requests = await mockApi(page, { status: 502 });
  await openTriage(page);

  await chooseAndSend(page);

  await expect(page.getByRole("alert")).toHaveText(FAILURE);
  await expect(page.getByText("SERVER DETAIL")).toHaveCount(0);
  await expect(viewer(page)).toBeVisible();
  await sendButton(page).click();
  await expect.poll(() => requests.length).toBe(2);
  await expect(page.getByRole("alert")).toHaveText(FAILURE);
});

test("completes the triage and the choice with the keyboard only", async ({
  page,
}) => {
  await mockApi(page);
  await openTriage(page);

  async function tabTo(target: Locator) {
    for (let turn = 0; turn < 30; turn++) {
      await page.keyboard.press("Tab");
      if (await target.evaluate((node) => node === document.activeElement)) {
        return;
      }
    }
    throw new Error("Tab did not reach the control.");
  }

  // Registered early: Playwright turns file chooser interception on without
  // waiting for it, so a listener added right before Enter can be too late.
  const chooser = page.waitForEvent("filechooser");
  // If Tab fails first, this keeps the pending wait from adding a second error.
  chooser.catch(() => {});
  await tabTo(fileInput(page));
  await page.keyboard.press("Enter");
  await (await chooser).setFiles(fakePdf());
  await tabTo(sendButton(page));
  await page.keyboard.press("Enter");
  await expect(page.getByText(REASON)).toBeVisible();

  await tabTo(options(page).first());
  await expect(options(page).first()).not.toBeChecked();
  await expect(options(page).first()).not.toHaveCSS("outline-style", "none");
  await page.keyboard.press("Space");
  await expect(options(page).first()).toBeChecked();
  await expect(chosen(page)).toContainText(customers[0]!.name);
  await page.keyboard.press("ArrowDown");
  await expect(options(page).nth(1)).toBeChecked();
  await expect(options(page).nth(1)).toBeFocused();
  await expect(chosen(page)).toContainText(customers[1]!.name);
  await expect(chosen(page)).toContainText(NOTICE);
});

test("lets keyboard focus enter and leave the PDF viewer", async ({ page }) => {
  await mockApi(page);
  await openTriage(page);
  expect(await page.evaluate(() => navigator.pdfViewerEnabled)).toBe(true);
  await chooseAndSend(page);
  await expect(page.getByText(REASON)).toBeVisible();

  const inViewer = () =>
    page.evaluate(() => document.activeElement?.tagName === "IFRAME");

  async function pressUntil(key: string, wanted: boolean) {
    for (let turn = 0; turn < 40; turn++) {
      await page.keyboard.press(key);
      if ((await inViewer()) === wanted) return true;
    }

    return false;
  }

  await options(page).first().focus();
  expect(await pressUntil("Tab", true), "Tab enters the viewer").toBe(true);
  expect(await pressUntil("Tab", false), "Tab leaves the viewer").toBe(true);
  await options(page).first().focus();
  expect(await pressUntil("Tab", true)).toBe(true);
  expect(
    await pressUntil("Shift+Tab", false),
    "Shift+Tab leaves the viewer",
  ).toBe(true);
});

test("puts the result and the document side by side on a wide window", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await mockApi(page);
  await openTriage(page);
  await chooseAndSend(page);
  await expect(page.getByText(REASON)).toBeVisible();
  await options(page).first().check();

  const shown = (await documentRegion(page).boundingBox())!;

  for (const [name, part] of Object.entries(resultParts(page))) {
    const area = await drawnArea(part);

    expect(area.right, `${name} ends before the document`).toBeLessThanOrEqual(
      shown.x,
    );
    expect(area.bottom, `${name} is beside the document`).toBeGreaterThan(
      shown.y,
    );
  }
  await expectNoHorizontalScroll(page);
});

test("stacks the document below the result at 390 px without horizontal scroll", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockApi(page);
  await openTriage(page);
  const name = `${"pedido-ficticio-com-nome-muito-longo-".repeat(4)}.pdf`;
  await chooseAndSend(page, name);
  await expect(page.getByText(REASON)).toBeVisible();
  await expect(documentRegion(page).getByText(name)).toBeVisible();
  await options(page).first().check();
  await expect(chosen(page)).toContainText(customers[0]!.name);

  const shown = (await documentRegion(page).boundingBox())!;

  for (const [name, part] of Object.entries(resultParts(page))) {
    const area = await drawnArea(part);

    expect(area.bottom, `${name} is above the document`).toBeLessThanOrEqual(
      shown.y,
    );
    expect(area.left, `${name} starts on screen`).toBeGreaterThanOrEqual(0);
    expect(area.right, `${name} ends on screen`).toBeLessThanOrEqual(390);
  }
  await expectNoHorizontalScroll(page);
});

test("shows the viewer in a browser with PDF support", async ({ page }) => {
  await mockApi(page);
  await openTriage(page);
  expect(await page.evaluate(() => navigator.pdfViewerEnabled)).toBe(true);

  await fileInput(page).setInputFiles(fakePdf());

  await expect(viewer(page)).toBeVisible();
  await expect(viewer(page)).toHaveAttribute("src", /^blob:/);
  await expect(page.getByText(UNSUPPORTED)).toHaveCount(0);
  // The browser's own viewer took the document: its frame reports a PDF.
  await expect
    .poll(async () => {
      const frames = page.frames().slice(1);
      const types = await Promise.all(
        frames.map((frame) =>
          frame.evaluate(() => document.contentType).catch(() => ""),
        ),
      );

      return types;
    })
    .toContain("application/pdf");
});

test("explains instead of showing a viewer without PDF support, and still sends", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, "pdfViewerEnabled", {
      get: () => false,
    });
  });
  const requests = await mockApi(page);
  await openTriage(page);

  await chooseAndSend(page);

  await expect(documentRegion(page).getByText(UNSUPPORTED)).toBeVisible();
  await expect(page.locator("iframe")).toHaveCount(0);
  await expect(page.getByText(REASON)).toBeVisible();
  expect(requests).toHaveLength(1);
  await expectAccessible(page);
});

test("loses the document, result and choice on reload", async ({ page }) => {
  const requests = await mockApi(page);
  await openTriage(page);
  await chooseAndSend(page);
  await options(page).nth(1).check();
  await expect(chosen(page)).toContainText(customers[1]!.name);
  await expect(viewer(page)).toBeVisible();

  await page.reload();
  await openTriage(page);

  await expect(page.getByText(REASON)).toHaveCount(0);
  await expect(page.getByRole("radio")).toHaveCount(0);
  await expect(chosen(page)).toHaveCount(0);
  await expect(documentRegion(page)).toHaveCount(0);
  await expect(sendButton(page)).toBeDisabled();
  expect(requests).toHaveLength(1);
});

for (const width of [1280, 390]) {
  test(`has no accessibility violation before sending, with a result and a choice at ${width} px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    let releaseAnswer = () => {};
    await mockApi(page, {
      wait: new Promise<void>((resolve) => {
        releaseAnswer = resolve;
      }),
    });
    await openTriage(page);
    await expectAccessible(page);

    await chooseAndSend(page);
    await expect(page.getByText(/Analisando o documento/)).toBeVisible();
    await expectAccessible(page);

    releaseAnswer();
    await expect(page.getByText(REASON)).toBeVisible();
    await expect(viewer(page)).toBeVisible();
    expect(await expectAccessible(page)).toContain("frame-title");

    await options(page).first().check();
    await expect(chosen(page)).toContainText(NOTICE);
    await expectAccessible(page);
  });

  test(`has no accessibility violation with a failure at ${width} px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    await mockApi(page, { status: 502 });
    await openTriage(page);

    await chooseAndSend(page);

    await expect(page.getByRole("alert")).toHaveText(FAILURE);
    await expectAccessible(page);
  });
}
