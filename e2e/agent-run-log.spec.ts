import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

import {
  columns,
  emptyHistory,
  makeHistory,
  makeRun,
} from "../src/features/agent-run-log/__tests__/fixtures";
import {
  agentRunsPath,
  expectCardLayout,
  expectNoSidewaysScroll,
  expectTableLayout,
  historyRegion,
  longRefusedName,
  mockAgentRunsApi,
  runsTable,
} from "./support/agent-run-log";
import {
  appearances,
  chooseAppearance,
  expectAppearance,
} from "./support/appearance";
import { waitForSettledAnimations } from "./support/settled-animations";

test.describe.configure({ mode: "parallel" });

const sizes = [
  { width: 1280, height: 800, layout: "table" },
  { width: 1024, height: 768, layout: "cards" },
  { width: 390, height: 844, layout: "cards" },
];

async function expectNoAccessibilityViolations(page: Page) {
  await waitForSettledAnimations(page);
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();

  expect(violations).toEqual([]);
}

// The box of what a cell holds, apart from the box of the cell.
const contentBox = (cell: Locator) =>
  cell.evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    const content = range.getBoundingClientRect();
    const own = element.getBoundingClientRect();

    return {
      left: content.left,
      offsetX: content.left + content.width / 2 - (own.left + own.width / 2),
      offsetY: content.top + content.height / 2 - (own.top + own.height / 2),
      clearance: Math.min(content.left - own.left, own.right - content.right),
      borderLeft: getComputedStyle(element).borderLeftWidth,
      fontSize: parseFloat(getComputedStyle(element).fontSize),
    };
  });

for (const appearance of appearances) {
  for (const { width, height, layout } of sizes) {
    test.describe(`${width} px, ${appearance}`, () => {
      test.beforeEach(async ({ page }) => {
        await page.setViewportSize({ width, height });
        await chooseAppearance(page, appearance);
      });

      test(`Nothing scrolls sideways and the history is shown as ${layout}`, async ({
        page,
      }) => {
        await mockAgentRunsApi(page);
        await page.goto(agentRunsPath);

        await expect(runsTable(page)).toBeVisible();
        await expectAppearance(page, appearance);
        if (layout === "table") await expectTableLayout(page);
        else await expectCardLayout(page);
        await expectNoSidewaysScroll(page);

        // The long refused name wraps inside its own cell.
        const name = runsTable(page).getByText(longRefusedName);
        const [nameBox, cellBox] = await Promise.all([
          name.boundingBox(),
          runsTable(page)
            .getByRole("cell")
            .filter({ hasText: longRefusedName })
            .boundingBox(),
        ]);
        expect(nameBox!.x).toBeGreaterThanOrEqual(cellBox!.x - 1);
        expect(nameBox!.x + nameBox!.width).toBeLessThanOrEqual(
          cellBox!.x + cellBox!.width + 1,
        );

        // A called name that fits its cell stays on one line.
        const called = await runsTable(page)
          .getByText("list_receivables")
          .first()
          .boundingBox();
        expect(called!.height).toBeLessThan(28);

        await expectNoAccessibilityViolations(page);
      });

      test("Automatic accessibility check: empty history", async ({ page }) => {
        await mockAgentRunsApi(page, { body: emptyHistory });
        await page.goto(agentRunsPath);

        await expect(
          historyRegion(page).getByText("Nenhuma execução registrada."),
        ).toBeVisible();
        await expectAppearance(page, appearance);
        await expectNoSidewaysScroll(page);
        await expectNoAccessibilityViolations(page);
      });

      test("Automatic accessibility check: failure", async ({ page }) => {
        await mockAgentRunsApi(page, { status: 500 });
        await page.goto(agentRunsPath);

        await expect(page.getByRole("alert")).toContainText(
          "Não foi possível carregar as execuções.",
        );
        await expectAppearance(page, appearance);
        await expectNoSidewaysScroll(page);
        await expectNoAccessibilityViolations(page);
      });
    });
  }

  test(`Result colors keep their contrast, ${appearance}`, async ({ page }) => {
    await chooseAppearance(page, appearance);
    await mockAgentRunsApi(page);
    await page.goto(agentRunsPath);
    await expect(runsTable(page)).toBeVisible();
    await expectAppearance(page, appearance);
    await waitForSettledAnimations(page);

    const ratios = await page
      .locator('[data-tone="warning"], [data-tone="danger"]')
      .evaluateAll((labels) =>
        labels.map((label) => {
          const luminance = (color: string) => {
            const [r, g, b] = color
              .match(/[\d.]+/g)!
              .slice(0, 3)
              .map((channel) => {
                const value = Number(channel) / 255;

                return value <= 0.04045
                  ? value / 12.92
                  : ((value + 0.055) / 1.055) ** 2.4;
              });

            return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
          };
          let painted: Element = label;
          while (
            getComputedStyle(painted).backgroundColor === "rgba(0, 0, 0, 0)" &&
            painted.parentElement
          ) {
            painted = painted.parentElement;
          }
          const colors = [
            getComputedStyle(label).color,
            getComputedStyle(painted).backgroundColor,
          ];
          const [light, dark] = colors.map(luminance).sort((a, b) => b - a);

          return {
            label: label.textContent,
            rgb: colors.every((color) => color.startsWith("rgb")),
            ratio: (light! + 0.05) / (dark! + 0.05),
          };
        }),
      );

    expect(ratios).toHaveLength(6);
    for (const { label, rgb, ratio } of ratios) {
      expect(rgb, `${label}: colors read as rgb`).toBe(true);
      expect(ratio, `${label}`).toBeGreaterThanOrEqual(4.5);
    }
  });
}

test("Wide window: the runs are a table with its eight column headers", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await mockAgentRunsApi(page);
  await page.goto(agentRunsPath);

  await expectTableLayout(page);
});

test("centers every header and value and rules the columns apart", async ({
  page,
}) => {
  await mockAgentRunsApi(page, { body: makeHistory() });
  await page.goto(agentRunsPath);
  await expectTableLayout(page);
  await waitForSettledAnimations(page);

  for (const role of ["columnheader", "cell"] as const) {
    const cells = await runsTable(page).getByRole(role).all();
    expect(cells).toHaveLength(8);

    for (const [index, cell] of cells.entries()) {
      const box = await contentBox(cell);
      const name = `${role} of ${columns[index]}`;

      expect(Math.abs(box.offsetX), name).toBeLessThanOrEqual(2);
      expect(Math.abs(box.offsetY), name).toBeLessThanOrEqual(2);
      expect(box.clearance, name).toBeGreaterThan(1);
      expect(box.borderLeft === "0px", name).toBe(index === 0);
    }
  }
});

test("Narrow window: each run is a card", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockAgentRunsApi(page, {
    body: makeHistory([makeRun(), makeRun({ id: "run-2" })]),
  });
  await page.goto(agentRunsPath);
  await expectCardLayout(page);
  await waitForSettledAnimations(page);

  const rows = runsTable(page).getByRole("row");
  const first = rows.nth(1);

  // The first line: the result on the left, the date and time on the right.
  const [result, date, time] = await Promise.all(
    ["Concluída", "08/12/2026", "12:55"].map((text) =>
      first.getByText(text, { exact: true }).boundingBox(),
    ),
  );
  expect(Math.abs(date!.y - time!.y)).toBeLessThanOrEqual(3);
  expect(time!.x).toBeGreaterThan(date!.x);
  expect(date!.x).toBeGreaterThan(result!.x + result!.width);
  expect(Math.abs(date!.y - result!.y)).toBeLessThanOrEqual(8);

  const names = columns.slice(2);
  const cells = first.getByRole("cell");
  let above = result!.y;

  for (const [index, name] of names.entries()) {
    const label = first.getByText(name, { exact: true });
    const value = cells.nth(index + 2);
    const [labelBox, valueBox] = await Promise.all([
      label.boundingBox(),
      value.boundingBox(),
    ]);

    expect(labelBox!.y, name).toBeGreaterThan(above);
    expect(valueBox!.x, name).toBeGreaterThanOrEqual(
      labelBox!.x + labelBox!.width,
    );
    above = labelBox!.y;

    const labelSize = await label.evaluate((element) =>
      parseFloat(getComputedStyle(element).fontSize),
    );
    expect(labelSize, name).toBeGreaterThan((await contentBox(value)).fontSize);
  }

  await expect(cells.nth(2)).toHaveText("Contrato");
  await expect(cells.nth(3)).toHaveText("US$ 0,01785");
  await expect(cells.nth(4)).toHaveText("34 ms");
  expect((await cells.nth(5).innerText()).replace(/\s+/g, " ").trim()).toBe(
    "3.700 entrada · 450 saída",
  );
  await expect(cells.nth(6)).toHaveText("find_customer");
  await expect(cells.nth(7)).toHaveText('"drop_all"');

  // Every value of every card starts at the same distance from the left.
  const starts: number[] = [];
  for (const row of [rows.nth(1), rows.nth(2)]) {
    for (let column = 2; column < 8; column++) {
      starts.push((await contentBox(row.getByRole("cell").nth(column))).left);
    }
  }
  expect(Math.max(...starts) - Math.min(...starts)).toBeLessThanOrEqual(1);
});

test("Cards keep the table semantics", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockAgentRunsApi(page, { body: makeHistory() });
  await page.goto(agentRunsPath);
  await expectCardLayout(page);

  await expect(runsTable(page).getByRole("columnheader")).toHaveText(columns);
  await expect(runsTable(page).getByRole("cell")).toHaveCount(8);
});

test("Narrow screen: the two indicators are stacked, side by side when wide", async ({
  page,
}) => {
  await mockAgentRunsApi(page, { body: makeHistory() });
  await page.goto(agentRunsPath);
  const cell = (label: string) =>
    page.getByRole("term").filter({ hasText: label }).locator("..");
  const cost = cell("Custo médio por documento");
  const completed = cell("Execuções concluídas");
  await expect(runsTable(page)).toBeVisible();
  await waitForSettledAnimations(page);

  const [wideCost, wideCompleted] = await Promise.all([
    cost.boundingBox(),
    completed.boundingBox(),
  ]);
  expect(Math.abs(wideCost!.y - wideCompleted!.y)).toBeLessThanOrEqual(1);
  expect(wideCost!.width).toBeGreaterThan(wideCompleted!.width);

  await page.setViewportSize({ width: 390, height: 844 });

  const [narrowCost, narrowCompleted] = await Promise.all([
    cost.boundingBox(),
    completed.boundingBox(),
  ]);
  expect(narrowCompleted!.y).toBeGreaterThanOrEqual(
    narrowCost!.y + narrowCost!.height - 1,
  );
  expect(
    Math.abs(narrowCost!.width - narrowCompleted!.width),
  ).toBeLessThanOrEqual(1);
});

test("Failure is announced with a button at least 44 px high and a visible focus", async ({
  page,
}) => {
  await mockAgentRunsApi(page, { status: 500 });
  await page.goto(agentRunsPath);
  const retry = page.getByRole("button", { name: "Tentar novamente" });
  await expect(retry).toBeVisible();

  const button = (await retry.boundingBox())!;
  expect(button.height).toBeGreaterThanOrEqual(44);

  // The failure is centered in the body of the history section.
  const section = (await historyRegion(page).boundingBox())!;
  expect(
    Math.abs(button.x + button.width / 2 - (section.x + section.width / 2)),
  ).toBeLessThanOrEqual(2);

  // Reached with the keyboard, so that the focus indicator applies.
  for (let step = 0; step < 15; step++) {
    await page.keyboard.press("Tab");
    if (await retry.evaluate((element) => element === document.activeElement)) {
      break;
    }
  }
  await expect(retry).toBeFocused();
  const outline = await retry.evaluate((element) => {
    const { outlineStyle, outlineWidth } = getComputedStyle(element);

    return { outlineStyle, outlineWidth: parseFloat(outlineWidth) };
  });
  expect(outline.outlineStyle).not.toBe("none");
  expect(outline.outlineWidth).toBeGreaterThan(0);
});

test("Other roles neither see nor open the screen: a seller sends no request", async ({
  page,
}) => {
  const runsRequests = await mockAgentRunsApi(page, { role: "SELLER" });
  await page.goto(agentRunsPath);

  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Você não tem acesso a esta página",
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Execuções do agente" }),
  ).toHaveCount(0);
  expect(runsRequests).toHaveLength(0);
});
