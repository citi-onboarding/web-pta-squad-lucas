import { describe, expect, it, vi } from "vitest";

import { createScene } from "../scene/create-scene";

// jsdom has no WebGL, so the renderer is replaced by a stand-in that records
// whether its context was released.
const renderer = vi.hoisted(() => ({
  dispose: vi.fn(),
  forceContextLoss: vi.fn(),
}));

vi.mock("three", async (importOriginal) => {
  const actual = await importOriginal<typeof import("three")>();

  class WebGLRenderer {
    shadowMap = { enabled: false, type: 0 };
    outputColorSpace = "";
    toneMapping = 0;
    toneMappingExposure = 1;
    setPixelRatio() {}
    dispose = renderer.dispose;
    forceContextLoss = renderer.forceContextLoss;
  }

  return { ...actual, WebGLRenderer };
});

vi.mock("../scene/environment", () => ({
  createEnvironment: () => {
    throw new Error("The environment shader failed to compile.");
  },
}));

describe("createScene", () => {
  it("releases the WebGL context when building the scene fails", () => {
    const stage = document.createElement("div");
    const canvas = document.createElement("canvas");

    expect(() => createScene(stage, canvas)).toThrow(
      "The environment shader failed to compile.",
    );
    expect(renderer.dispose).toHaveBeenCalledOnce();
    expect(renderer.forceContextLoss).toHaveBeenCalledOnce();
  });
});
