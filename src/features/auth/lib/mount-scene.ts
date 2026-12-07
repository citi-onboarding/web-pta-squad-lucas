import { reportError } from "@/shared/lib/report-error";

import type { LoadScene, SceneController } from "../types/scene";

// WebGL2 only. The probe uses its own canvas and releases its context at once.
function offersWebGL2() {
  if (typeof WebGL2RenderingContext === "undefined") return false;

  const context = document.createElement("canvas").getContext("webgl2");

  context?.getExtension("WEBGL_lose_context")?.loseContext();

  return context !== null;
}

// A built scene with the element it listens to and draws in.
type BuiltScene = {
  host: HTMLDivElement;
  canvas: HTMLCanvasElement;
  controller: SceneController;
};

// At most one scene of a screen that was left, off the document (where its
// frame loop stops), so that "Sair" shows it again without building another.
let kept: BuiltScene | null = null;

// Empties that place. The scene is handed over only if it can be shown again;
// otherwise it is disposed.
function takeKept(isWanted: boolean) {
  const scene = kept;

  kept = null;
  if (scene && !(isWanted && scene.controller.isDrawable())) {
    scene.controller.dispose();

    return null;
  }

  return scene;
}

// Disposes the kept scene, so that nothing of one test reaches the next.
export function releaseKeptScene() {
  takeKept(false);
}

type MountSceneOptions = {
  layer: HTMLElement;
  loadScene: LoadScene;
  // Only the return after "Sair" shows the kept scene again: any other arrival
  // builds its own, with its introduction.
  isReturn: boolean;
  // Asked when the scene is created or shown again.
  startsConnected: () => boolean;
  onReady: (controller: SceneController, startedConnected: boolean) => void;
  onGone: () => void;
  // The scene cannot be shown, as opposed to being released.
  onFail: () => void;
};

// Shows the kept scene at once, or loads and creates one after the first paint,
// and returns its release.
export function mountScene({
  layer,
  loadScene,
  isReturn,
  startsConnected,
  onReady,
  onGone,
  onFail,
}: MountSceneOptions) {
  let built: BuiltScene | null = null;
  let isReleased = false;
  let frame = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const leave = (canBeKept: boolean) => {
    if (isReleased) return;

    isReleased = true;
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    if (built) {
      // Removed first: disposing the renderer loses the context on purpose.
      built.canvas.removeEventListener("webglcontextlost", fallBack);
      built.host.remove();
      if (canBeKept && !kept && built.controller.isDrawable()) kept = built;
      else built.controller.dispose();
    }
    onGone();
  };
  const release = () => leave(true);
  // The static image takes the place of the scene.
  const fallBack = () => {
    if (isReleased) return;

    leave(false);
    onFail();
  };
  const present = (scene: BuiltScene, isConnected: boolean) => {
    built = scene;
    scene.canvas.addEventListener("webglcontextlost", fallBack);
    // One frame lets the canvas be styled before it is shown.
    frame = requestAnimationFrame(() => onReady(scene.controller, isConnected));
  };
  const start = async () => {
    // The scene stays bound to this element, which moves along with it. Each
    // scene gets its own canvas: a released context cannot be reused.
    const host = document.createElement("div");

    try {
      if (!offersWebGL2()) {
        fallBack();

        return;
      }

      const { createScene } = await loadScene();

      // A scene that arrives after the screen was left is discarded.
      if (isReleased) return;

      const canvas = document.createElement("canvas");

      host.className = "scene-host";
      canvas.setAttribute("aria-hidden", "true");
      host.append(canvas);
      layer.append(host);

      const isConnected = startsConnected();
      const controller = createScene(host, canvas, {
        startsConnected: isConnected,
      });

      present({ host, canvas, controller }, isConnected);
    } catch (error) {
      host.remove();
      fallBack();
      void reportError(error, { feature: "sign-in-scene" });
    }
  };

  const reused = takeKept(isReturn);

  if (reused) {
    const isConnected = startsConnected();

    layer.append(reused.host);
    reused.controller.rewind(isConnected);
    present(reused, isConnected);
  } else {
    // The callback of a frame runs before its paint, so the work waits a task.
    frame = requestAnimationFrame(() => {
      timer = setTimeout(() => void start(), 0);
    });
  }

  return release;
}
