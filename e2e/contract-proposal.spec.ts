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

// The portal's PDF viewer draws the document after it loads, so the keyboard
// steps start only once the page is drawn. Before develop's redesign this
// waited for the browser's own viewer in a frame, which the portal no longer
// uses.
async function waitForViewer(page: Page) {
  await expect(
    page
      .getByRole("region", { name: "Documento original" })
      .locator("canvas")
      .first(),
  ).toBeVisible();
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

// The brand amber of the save button and the timeline tick.
const AMBER = "rgb(244, 165, 36)";

// The focused control has the 2 px outline in the focus color of the theme,
// which is the text color in the light theme, or in amber on the navy bar of
// the saved contract (design D16).
async function expectVisibleFocus(target: Locator, onNavy = false) {
  await expect(target).toBeFocused();
  const text = await target
    .page()
    .evaluate(() => getComputedStyle(document.body).color);

  await expect(target).toHaveCSS("outline-style", "solid");
  await expect(target).toHaveCSS("outline-width", "2px");
  await expect(target).toHaveCSS("outline-color", onNavy ? AMBER : text);
}

// The entrance of each part ends before anything is measured.
async function settle(page: Page) {
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter(
          (animation) => animation.effect?.getTiming().iterations !== Infinity,
        )
        .map((animation) => animation.finished),
    ),
  );
}

// The CSS animations of the proposal, as the browser runs them.
function proposalAnimations(page: Page) {
  return page.evaluate(() =>
    document
      .getAnimations()
      .filter((animation) => animation instanceof CSSAnimation)
      .map((animation) => ({
        name: (animation as CSSAnimation).animationName,
        delay: Math.round(Number(animation.effect?.getTiming().delay ?? 0)),
      })),
  );
}

async function expectAccessible(page: Page) {
  await settle(page);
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

  await expectVisibleFocus(confirmation(page), true);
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

// The stored choice of the "Modo escuro" switch, read before the first paint.
async function useTheme(page: Page, theme: "light" | "dark") {
  if (theme === "dark") {
    await page.addInitScript(() =>
      localStorage.setItem("distrilux.theme", "dark"),
    );
  }
}

async function expectTheme(page: Page, theme: "light" | "dark") {
  if (theme === "dark") {
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  } else {
    await expect(page.locator("html")).not.toHaveAttribute(
      "data-theme",
      "dark",
    );
  }
}

for (const theme of ["light", "dark"] as const)
  for (const width of [1040, 375]) {
    test(`shows the manager's form without violation or overflow at ${width} px, ${theme}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 812 });
      await useTheme(page, theme);
      await mockApi(page);
      await triage(page);
      await expectTheme(page, theme);
      await page.getByRole("searchbox", { name: SEARCH }).fill("Pesquisado");
      await expect(radio(page, "Pesquisado Sete")).toBeVisible();

      await expectNoHorizontalScroll(page);
      await expectAccessible(page);

      // Develop's review workspace: the document on the left, or above on a
      // narrow screen, and the proposal panel beside or below it.
      const proposalBox = (await page
        .getByRole("region", { name: "Proposta de triagem" })
        .boundingBox())!;
      const documentBox = (await page
        .getByRole("region", { name: "Documento original" })
        .boundingBox())!;

      if (width === 1040) {
        expect(documentBox.x + documentBox.width).toBeLessThanOrEqual(
          proposalBox.x,
        );
      } else {
        expect(documentBox.y + documentBox.height).toBeLessThanOrEqual(
          proposalBox.y,
        );
      }

      // With errors.
      await field(page, "Número do contrato").fill("");
      await field(page, "Fim da vigência").fill("30/02/2027");
      await save(page).click();
      await expect(page.getByText("Esta data não existe.")).toBeVisible();
      await expectNoHorizontalScroll(page);
      await expectAccessible(page);

      // The dialog. With a result on screen the send action reads "Reanalisar".
      await page.getByRole("button", { name: "Reanalisar" }).click();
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

    test(`shows the seller's proposal without violation or overflow at ${width} px, ${theme}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 812 });
      await useTheme(page, theme);
      await mockApi(page, { role: "SELLER" });
      await triage(page);
      await expectTheme(page, theme);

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

test("brings the summary and the sections in one after another", async ({
  page,
}) => {
  await mockApi(page);
  await triage(page);

  const rises = (await proposalAnimations(page)).filter(
    ({ name }) => name === "proposal-rise",
  );

  // The prototype's order: the summary, the type, the warnings, the four
  // sections, the notes, and the steps.
  expect(rises.map(({ delay }) => delay)).toEqual([
    0, 70, 140, 210, 280, 350, 420, 490, 560,
  ]);
});

test("lets nothing move when the reader asks for less motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await mockApi(page);
  await triage(page);

  expect(await proposalAnimations(page)).toEqual([]);
  await expect(section(page).locator("header")).toHaveCSS("opacity", "1");

  await field(page, "Fim da vigência").fill("10/12/2026");
  await radio(page, "Fictícias Dois").check();
  await save(page).click();
  await expect(confirmation(page)).toBeFocused();

  expect(await proposalAnimations(page)).toEqual([]);
});

test("keeps Salvar contrato in view at 375 px without covering the focused field", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await mockApi(page);
  await triage(page);
  // The top of the form: its first section.
  await page
    .getByRole("heading", { name: "Dados do contrato" })
    .evaluate((title) => title.scrollIntoView({ block: "start" }));

  await expect(save(page)).toBeInViewport();

  // A field reached by Tab is scrolled above the save bar.
  const terms = field(page, "Condições de pagamento");
  await terms.focus();
  await settle(page);
  const termsBox = (await terms.boundingBox())!;
  const saveBox = (await save(page).boundingBox())!;
  expect(saveBox.y + saveBox.height).toBeLessThanOrEqual(812);
  expect(termsBox.y + termsBox.height).toBeLessThanOrEqual(saveBox.y);
});

test("shows the whole long texts without overflow at 375 px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await mockApi(page, { role: "SELLER" });
  await triage(page);
  const toggles = section(page).getByRole("button", { name: "ver completo" });
  const count = await toggles.count();
  expect(count).toBeGreaterThan(0);

  for (let index = 0; index < count; index++) {
    await toggles.first().click();
  }

  await expect(
    section(page).getByRole("button", { name: "ver menos" }),
  ).toHaveCount(count);
  await expectNoHorizontalScroll(page);
  await expectAccessible(page);
});

// Visual adjustments: "Alterado" is the only mark, a colored word with no dot,
// outline, or fill, and the proposal uses one sans font.
test("draws Alterado as a word, with no dot, outline, or fill", async ({
  page,
}) => {
  await mockApi(page);
  await triage(page);
  await settle(page);

  await expect(section(page).locator("[data-mark]")).toHaveCount(0);
  await field(page, "Aviso prévio (dias)").fill("20");
  await settle(page);

  const marks = section(page).locator("[data-mark]");
  await expect(marks).toHaveCount(1);
  await expect(marks).toHaveText("Alterado");
  await expect(marks).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(marks).toHaveCSS("border-top-width", "0px");
  await expect(marks.locator("*")).toHaveCount(0);
  await expect(section(page)).not.toContainText(
    /Do documento|Calculado|Atenção/,
  );
});

for (const { theme, bar } of [
  { theme: "light", bar: "rgb(11, 22, 51)" },
  { theme: "dark", bar: "rgb(32, 46, 70)" },
]) {
  test(`opens each section with a flat bar on a rounded card in the ${theme} theme`, async ({
    page,
  }) => {
    await page.addInitScript(
      (value) => localStorage.setItem("distrilux.theme", value),
      theme,
    );
    await mockApi(page);
    await triage(page);
    await settle(page);

    const card = section(page).locator('[data-proposal-section="contract"]');
    const header = card.locator("> div").first();
    await expect(header).toHaveCSS("background-color", bar);
    await expect(header).toHaveCSS("background-image", "none");
    await expect(card).toHaveCSS("border-top-left-radius", "14px");
    if (theme === "light") {
      await expect(header.getByRole("heading")).toHaveCSS(
        "color",
        "rgb(255, 255, 255)",
      );
      await expect(card).not.toHaveCSS("box-shadow", "none");
    }

    // The ring of a changed value follows the theme.
    await field(page, "Aviso prévio (dias)").fill("20");
    await settle(page);
    await expect(section(page).locator('[data-state="changed"]')).toHaveCSS(
      "box-shadow",
      theme === "light" ? /rgb\(221, 243, 241\)/ : /rgb\(27, 58, 66\)/,
    );
  });
}

test("shows the proposal in one sans font", async ({ page }) => {
  await mockApi(page);
  await triage(page);
  await settle(page);

  const fonts = await section(page).evaluate((root) => [
    ...new Set(
      [root, ...root.querySelectorAll("*")].map(
        (node) => getComputedStyle(node).fontFamily,
      ),
    ),
  ]);
  expect(fonts.filter((font) => /mono|consolas/i.test(font))).toEqual([]);
});

test("marks the notice deadline with an amber tick", async ({ page }) => {
  await mockApi(page);
  await triage(page);
  await settle(page);

  const tick = section(page).locator("[data-timeline-tick]");
  await expect(tick).toHaveCSS("width", "3px");
  await expect(tick).toHaveCSS("height", "20px");
  await expect(tick).toHaveCSS("background-color", AMBER);
  await expect(tick).toHaveCSS("transform", "none");
});

for (const panel of [375, 460, 540, 700]) {
  test(`keeps one column of values in a ${panel} px panel`, async ({
    page,
  }) => {
    // Below 1024 px the review panel takes the page width less the frame
    // around it; the window is then set so that the panel is exactly as wide.
    await page.setViewportSize({ width: panel + 34, height: 900 });
    await mockApi(page);
    await triage(page);
    const reviewPanel = page.getByRole("region", {
      name: "Proposta de triagem",
    });
    const { width: drawn } = (await reviewPanel.boundingBox())!;
    await page.setViewportSize({
      width: Math.round(panel + 34 + panel - drawn),
      height: 900,
    });
    await settle(page);
    expect(Math.round((await reviewPanel.boundingBox())!.width)).toBe(panel);

    for (const part of await section(page)
      .locator("[data-proposal-section]")
      .all()) {
      const boxes = await part.locator("[data-state]").evaluateAll((cards) =>
        cards.map((card) => {
          const { x, width } = card.getBoundingClientRect();

          return `${Math.round(x)}:${Math.round(width)}`;
        }),
      );
      expect(new Set(boxes).size).toBe(1);
    }

    // No label is broken across lines.
    const lines = await section(page)
      .locator("label, dt")
      .evaluateAll((labels) =>
        labels
          .filter((label) => label.textContent!.length < 30)
          .map((label) => {
            const range = document.createRange();
            range.selectNodeContents(label);

            return new Set(
              [...range.getClientRects()].map((rect) => Math.round(rect.top)),
            ).size;
          }),
      );
    expect(Math.max(...lines)).toBe(1);
  });
}

test("saves with an amber button kept 12 px above the bottom", async ({
  page,
}) => {
  await mockApi(page);
  await triage(page);
  await settle(page);

  await expect(save(page)).toHaveCSS("background-color", AMBER);
  await expect(save(page)).toHaveCSS("color", "rgb(11, 22, 51)");
  await expect(save(page)).toHaveCSS("min-height", "44px");
  const bar = save(page).locator("xpath=..");
  await expect(bar).toHaveCSS("position", "sticky");
  await expect(bar).toHaveCSS("bottom", "12px");
  const form = (await section(page).locator("form").boundingBox())!;
  const button = (await save(page).boundingBox())!;
  expect(Math.round(button.x + button.width)).toBe(
    Math.round(form.x + form.width),
  );
});
