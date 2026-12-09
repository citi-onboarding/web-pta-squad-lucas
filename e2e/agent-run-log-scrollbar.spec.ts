import { expect, test } from "@playwright/test";

import {
  agentRunsPath,
  expectNoSidewaysScroll,
  expectTableLayout,
  mockAgentRunsApi,
  runsTable,
} from "./support/agent-run-log";
import {
  appearances,
  chooseAppearance,
  expectAppearance,
} from "./support/appearance";

// Playwright starts headless Chromium with --hide-scrollbars, which makes every
// scrollbar 0 px wide. This file starts its browser without that flag.
test.use({
  launchOptions: { ignoreDefaultArgs: ["--hide-scrollbars"] },
  viewport: { width: 1280, height: 800 },
});

for (const appearance of appearances) {
  test(`Wide window with a classic scrollbar, ${appearance}`, async ({
    page,
  }) => {
    await chooseAppearance(page, appearance);
    await mockAgentRunsApi(page);
    await page.goto(agentRunsPath);
    await expect(runsTable(page)).toBeVisible();
    await expectAppearance(page, appearance);

    await page.addStyleTag({
      content:
        ".shell-content { overflow-y: scroll } .shell-content::-webkit-scrollbar { width: 17px }",
    });
    // Without this the test would prove nothing.
    expect(
      await page
        .locator(".shell-content")
        .evaluate(
          (element: HTMLElement) => element.offsetWidth - element.clientWidth,
        ),
      "the work area has a 17 px scrollbar",
    ).toBe(17);

    await expect(runsTable(page)).toBeVisible();
    await expectTableLayout(page);
    await expectNoSidewaysScroll(page);
  });
}
