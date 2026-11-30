import { useEffect, useRef, useState } from "react";
import type { RefObject } from "react";

import { mountScene } from "../lib/mount-scene";
import type { LoadScene, SceneController } from "../types/scene";
import { BrandMark } from "./brand-mark";
import { StaticScene } from "./static-scene";

// Keeps three out of the entry chunk.
const loadSceneModule: LoadScene = () => import("../scene/create-scene");

type SceneStageProps = {
  isBusy: boolean;
  loadScene?: LoadScene;
  sceneRef: RefObject<SceneController | null>;
};

export function SceneStage({
  isBusy,
  loadScene = loadSceneModule,
  sceneRef,
}: SceneStageProps) {
  const stageRef = useRef<HTMLElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const [isReady, setIsReady] = useState(false);
  // Fixed at the first render, so that nothing recreates the scene.
  const [loader] = useState(() => loadScene);

  useEffect(
    () =>
      mountScene({
        stage: stageRef.current!,
        layer: layerRef.current!,
        loadScene: loader,
        onReady: (controller) => {
          sceneRef.current = controller;
          setIsReady(true);
        },
        onGone: () => {
          sceneRef.current = null;
          setIsReady(false);
        },
      }),
    [loader, sceneRef],
  );

  // Also reaches a scene that becomes ready while the sign-in is pending.
  useEffect(() => {
    if (isReady) sceneRef.current?.setBusy(isBusy);
  }, [isBusy, isReady, sceneRef]);

  return (
    <section
      aria-label="Ilustração: plugue DistriLux diante de uma tomada"
      className="stage"
      data-scene={isReady ? "ready" : "static"}
      ref={stageRef}
    >
      <BrandMark />
      <StaticScene />
      <div ref={layerRef} />
    </section>
  );
}
