import { reportError } from "@/shared/lib/report-error";

import type { LoadScene, SceneController } from "../types/scene";

// WebGL2 only. The probe uses its own canvas and releases its context at once.
function offersWebGL2() {
  if (typeof WebGL2RenderingContext === "undefined") return false;

  const context = document.createElement("canvas").getContext("webgl2");

  context?.getExtension("WEBGL_lose_context")?.loseContext();

  return context !== null;
}

type MountSceneOptions = {
  stage: HTMLElement;
  layer: HTMLElement;
  loadScene: LoadScene;
  // Asked when the scene is created, after it has loaded.
  startsConnected: () => boolean;
  onReady: (controller: SceneController, startedConnected: boolean) => void;
  onGone: () => void;
};

// Loads and creates one scene after the first paint, and returns its release.
export function mountScene({
  stage,
  layer,
  loadScene,
  startsConnected,
  onReady,
  onGone,
}: MountSceneOptions) {
  // Each scene gets its own canvas: a released context cannot be reused.
  const canvas = document.createElement("canvas");
  let controller: SceneController | null = null;
  let isReleased = false;
  let frame = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const release = () => {
    if (isReleased) return;

    isReleased = true;
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    // Removed first: disposing the renderer loses the context on purpose.
    canvas.removeEventListener("webglcontextlost", fallBack);
    controller?.dispose();
    canvas.remove();
    onGone();
  };
  // The static image stays, or comes back.
  const fallBack = () => release();
  const start = async () => {
    try {
      if (!offersWebGL2()) return;

      const { createScene } = await loadScene();

      // A scene that arrives after the screen was left is discarded.
      if (isReleased) return;

      canvas.setAttribute("aria-hidden", "true");
      layer.append(canvas);

      const isConnected = startsConnected();
      const created = createScene(stage, canvas, {
        startsConnected: isConnected,
      });

      controller = created;
      canvas.addEventListener("webglcontextlost", fallBack);
      // One frame lets the canvas be styled before it fades in.
      frame = requestAnimationFrame(() => onReady(created, isConnected));
    } catch (error) {
      fallBack();
      void reportError(error, { feature: "sign-in-scene" });
    }
  };

  // The callback of a frame runs before its paint, so the work waits one task.
  frame = requestAnimationFrame(() => {
    timer = setTimeout(() => void start(), 0);
  });

  return release;
}
