import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { RefObject } from "react";

import { mountScene } from "../lib/mount-scene";
import { prefersReducedMotion } from "../lib/prefers-reduced-motion";
import { watchInView } from "../lib/watch-in-view";
import type { LoadScene, SceneController, StageHandle } from "../types/scene";
import { BrandMark } from "./brand-mark";
import { StaticScene } from "./static-scene";

// How long the returning scene stays connected once it is on screen.
const PULL_BACK_DELAY_MS = 260;

// Keeps three out of the entry chunk.
const loadSceneModule: LoadScene = () => import("../scene/create-scene");

type SceneStageProps = {
  // How the screen was reached, when it was after "Sair".
  entry?: "signed-out";
  isBusy: boolean;
  loadScene?: LoadScene;
  // A picture, 3D or static, is on screen.
  onPainted?: () => void;
  sceneRef: RefObject<SceneController | null>;
  stageRef: RefObject<StageHandle | null>;
};

export function SceneStage({
  entry,
  isBusy,
  loadScene = loadSceneModule,
  onPainted,
  sceneRef,
  stageRef,
}: SceneStageProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  // The static image is only for a scene that cannot be shown.
  const [status, setStatus] = useState<"loading" | "ready" | "fallback">(
    "loading",
  );
  const isReady = status === "ready";
  // Fixed at the first render, so that nothing recreates the scene.
  const [loader] = useState(() => loadScene);
  const [isReturn] = useState(() => entry === "signed-out");

  useEffect(() => {
    const section = sectionRef.current!;
    const view = watchInView(section);
    let pullBack: number | undefined;
    const release = mountScene({
      layer: layerRef.current!,
      loadScene: loader,
      isReturn,
      startsConnected: () => isReturn && !prefersReducedMotion(),
      onReady: (controller, startedConnected) => {
        sceneRef.current = controller;
        setStatus("ready");
        if (startedConnected) {
          pullBack = window.setTimeout(
            () => controller.reset(),
            PULL_BACK_DELAY_MS,
          );
        }
      },
      onGone: () => {
        window.clearTimeout(pullBack);
        sceneRef.current = null;
        setStatus("loading");
      },
      onFail: () => setStatus("fallback"),
    });

    stageRef.current = { isInView: view.isInView, discard: release };

    return () => {
      stageRef.current = null;
      view.dispose();
      release();
    };
  }, [isReturn, loader, sceneRef, stageRef]);

  const reportPainted = useEffectEvent(() => onPainted?.());

  // Two frames after the picture is in the document, it is on screen.
  useEffect(() => {
    if (status === "loading") return;

    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => reportPainted());
    });

    return () => cancelAnimationFrame(frame);
  }, [status]);

  // Also reaches a scene that becomes ready while the sign-in is pending.
  useEffect(() => {
    if (isReady) sceneRef.current?.setBusy(isBusy);
  }, [isBusy, isReady, sceneRef]);

  return (
    <section
      aria-label="Ilustração: plugue DistriLux diante de uma tomada"
      className="stage"
      data-entry={isReturn ? "signed-out" : undefined}
      data-scene={status}
      ref={sectionRef}
    >
      <BrandMark />
      {status === "fallback" ? <StaticScene /> : null}
      <div ref={layerRef} />
    </section>
  );
}
