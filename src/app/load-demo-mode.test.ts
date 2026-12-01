import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

async function loadWith(value: string | undefined) {
  vi.stubEnv("VITE_DEMO_MODE", value);

  const { loadDemoMode } = await import("./load-demo-mode");
  const { getDemoMode } = await import("./demo-mode-slot");

  await loadDemoMode();

  return getDemoMode();
}

describe("demo mode build setting", () => {
  it("loads the demo only for the exact value true", async () => {
    expect(await loadWith("true")).not.toBeNull();
  });

  it.each([undefined, "", "false", "TRUE", "1"])(
    "keeps the demo out for %o",
    async (value) => {
      expect(await loadWith(value)).toBeNull();
    },
  );
});
