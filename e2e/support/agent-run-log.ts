import { expect } from "@playwright/test";
import type { Page } from "@playwright/test";

import {
  columns,
  makeHistory,
  makeRun,
  results,
} from "../../src/features/agent-run-log/__tests__/fixtures";

export const agentRunsPath = "/execucoes-do-agente";

// The longest name the contract allows, with nowhere to break.
export const longRefusedName = "x".repeat(64);

// One run of each result. The first is the run of "A successful run".
export const everyResult = makeHistory(
  results.map(([result], index) =>
    result === "success"
      ? makeRun()
      : makeRun({
          id: `run-${index + 1}`,
          result,
          documentType: null,
          toolsCalled: ["list_receivables", "find_customer"],
          toolsRefused: index === 1 ? [longRefusedName, ""] : [],
          durationMs: 75000,
          inputTokens: 41800,
          estimatedCostMicrocents: index === 2 ? 12345 : null,
        }),
  ),
);

// Simulated API: these tests prove nothing about cookies, CORS or the backend.
export async function mockAgentRunsApi(
  page: Page,
  {
    role = "ADMIN",
    body = everyResult as unknown,
    status = 200,
  }: { role?: string; body?: unknown; status?: number } = {},
) {
  const runsRequests: string[] = [];

  await page.route("**/api/v1/**", async (route) => {
    const { pathname } = new URL(route.request().url());
    const headers = {
      "access-control-allow-origin": new URL(page.url()).origin,
      "access-control-allow-credentials": "true",
      "access-control-allow-headers": "content-type",
    };

    if (pathname.endsWith("/auth/me")) {
      await route.fulfill({
        headers,
        json: {
          id: "3f0c8a52-6d1e-4b7a-9c43-2a5e8f1b7d90",
          name: "Test User",
          email: "user@example.com",
          role,
          erpSellerName: role === "SELLER" ? "TEST SELLER" : null,
        },
      });
    } else if (pathname.endsWith("/sync/status")) {
      await route.fulfill({
        headers,
        json: {
          lastSuccessfulSyncAt: "2026-11-27T17:05:00.000Z",
          running: false,
          erpAvailable: true,
        },
      });
    } else if (pathname.endsWith("/triage/runs")) {
      runsRequests.push(route.request().url());
      await route.fulfill({
        status,
        headers,
        json: status === 200 ? body : { status },
      });
    } else {
      await route.fulfill({ status: 404, headers, json: { status: 404 } });
    }
  });

  return runsRequests;
}

export const runsTable = (page: Page) =>
  page.getByRole("table", { name: "Execuções do agente de triagem" });

export const historyRegion = (page: Page) =>
  page.getByRole("region", { name: "Histórico de execuções" });

// The table layout: the eight column headers stand side by side on one line.
// The table role alone does not tell, because the cards have it too.
export async function expectTableLayout(page: Page) {
  const headers = runsTable(page).getByRole("columnheader");
  await expect(headers).toHaveText(columns);

  const boxes = await headers.evaluateAll((elements) =>
    elements.map((element) => {
      const { left, right, top, height, width } =
        element.getBoundingClientRect();

      return { left, right, middle: top + height / 2, width };
    }),
  );

  boxes.forEach((box, index) => {
    expect(box.width).toBeGreaterThan(60);
    expect(Math.abs(box.middle - boxes[0]!.middle)).toBeLessThanOrEqual(2);
    if (index > 0) {
      expect(box.left).toBeGreaterThanOrEqual(boxes[index - 1]!.right - 1);
    }
  });
}

// The card layout: the header row is left to assistive technology and every
// card shows the names of its values.
export async function expectCardLayout(page: Page) {
  const rows = runsTable(page).getByRole("row");
  await expect(rows.nth(1)).toBeVisible();

  const header = await rows.first().boundingBox();
  expect(header?.width ?? 0).toBeLessThanOrEqual(1);
  expect(header?.height ?? 0).toBeLessThanOrEqual(1);
  await expect(
    rows.nth(1).getByText("Documento", { exact: true }),
  ).toBeVisible();
}

export async function expectNoSidewaysScroll(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    ),
    "the page",
  ).toBeLessThanOrEqual(0);

  for (const [name, area] of [
    ["the work area", page.locator(".shell-content")],
    ["the history section", historyRegion(page)],
  ] as const) {
    expect(
      await area.evaluate(
        (element) => element.scrollWidth - element.clientWidth,
      ),
      name,
    ).toBeLessThanOrEqual(0);
  }

  if ((await runsTable(page).count()) > 0) {
    expect(
      await runsTable(page).evaluate(
        (element) => element.scrollWidth - element.clientWidth,
      ),
      "the table",
    ).toBeLessThanOrEqual(0);
  }
}
