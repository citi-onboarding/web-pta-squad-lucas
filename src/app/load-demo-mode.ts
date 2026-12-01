import { setDemoMode } from "./demo-mode-slot";

// Must run before the first API client is created.
export async function loadDemoMode() {
  // Vite writes the value into the build. Compared here, in place, so that a
  // normal build drops the branch and never emits the demo (design E3).
  if (import.meta.env.VITE_DEMO_MODE === "true") {
    const { demoMode } = await import("./demo/demo-mode");

    setDemoMode(demoMode);
  }
}
