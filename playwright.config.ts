import { defineConfig, devices } from "@playwright/test";

const port = 4173;
const demoPort = 4175;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    locale: "pt-BR",
    timezoneId: "America/Maceio",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: [
    {
      command: `pnpm build && pnpm preview --host 127.0.0.1 --port ${port}`,
      url: `http://127.0.0.1:${port}/health.json`,
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
    },
    // The demonstration build, for its own tests only.
    {
      command: `pnpm exec vite build --outDir dist-demo && pnpm exec vite preview --outDir dist-demo --host 127.0.0.1 --port ${demoPort}`,
      env: { VITE_DEMO_MODE: "true" },
      url: `http://127.0.0.1:${demoPort}/health.json`,
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
    },
  ],
});
