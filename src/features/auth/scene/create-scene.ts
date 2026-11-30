import * as T from "three";

import type { SceneController } from "../types/scene";
import { createArchitecture } from "./architecture";
import { createArcs } from "./arcs";
import { createCable } from "./cable";
import { createCamera, createParallax, fitCamera } from "./camera";
import { BG, TH } from "./constants";
import { createEnvironment } from "./environment";
import { createFrameLoop } from "./frame-loop";
import { createLights } from "./lights";
import { createMaterials } from "./materials";
import { createPlug } from "./plug";
import { createRestMotion } from "./rest-motion";
import { createSocket } from "./socket";
import { createSurfaceTextures, createTextureFactory } from "./textures";

function disposeMeshes(root: T.Object3D) {
  root.traverse((object) => {
    if (!(object instanceof T.Mesh)) return;

    object.geometry.dispose();
    [object.material].flat().forEach((material) => material.dispose());
  });
}

// Builds the scene, draws its first picture and animates it at rest.
export function createScene(
  stage: HTMLElement,
  canvas: HTMLCanvasElement,
): SceneController {
  const R = new T.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });

  R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  R.outputColorSpace = T.SRGBColorSpace;
  R.toneMapping = T.ACESFilmicToneMapping;
  R.toneMappingExposure = 1.0;
  R.shadowMap.enabled = true;
  R.shadowMap.type = T.PCFShadowMap;

  const scene = new T.Scene();

  scene.background = new T.Color(BG);
  scene.fog = new T.Fog(BG, 15, 34);

  const environment = createEnvironment(R);
  const textures = createTextureFactory(R);
  const M = createMaterials(
    createSurfaceTextures(textures.tex),
    environment.texture,
  );
  const rig = new T.Group();

  rig.rotation.y = TH;
  scene.add(rig);

  const plug = createPlug(rig, M);

  const sock = createSocket(rig, M);
  const architecture = createArchitecture(
    scene,
    rig,
    textures.tex,
    environment.texture,
  );
  const lights = createLights(scene, rig);
  const { key } = lights;
  const updateCable = createCable(scene, M.cable);
  const updateArcs = createArcs(scene, plug, sock);

  const cam = createCamera();
  const parallax = createParallax(stage);
  const measure = () => {
    const w = stage.clientWidth || 1;
    const h = stage.clientHeight || 1;

    R.setSize(w, h, false);

    return fitCamera(cam, rig, w, h);
  };
  let framing = measure();
  let isResized = false;
  const motion = createRestMotion({
    scene,
    plug,
    cam,
    key,
    parallax,
    amberLines: [architecture, lights],
    updateCable,
    updateArcs,
  });
  // Scene time, in real seconds since this point.
  const startedAt = performance.now();

  const draw = () => {
    if (isResized) {
      isResized = false;
      framing = measure();
    }
    motion.update((performance.now() - startedAt) / 1000, framing);
    R.render(scene, cam);
  };

  motion.update(0, framing);
  R.render(scene, cam);

  const loop = createFrameLoop(stage, draw);
  let size = `${stage.clientWidth}x${stage.clientHeight}`;
  const resizeObserver = new ResizeObserver(() => {
    const next = `${stage.clientWidth}x${stage.clientHeight}`;

    // The first report repeats the size already drawn.
    if (next === size) return;

    size = next;
    isResized = true;
    // Resizing clears the canvas, so a running scene draws before the paint.
    // A suspended one waits for its next frame.
    if (loop.isRunning()) draw();
  });

  resizeObserver.observe(stage);

  return {
    setBusy: motion.setBusy,
    dispose() {
      loop.dispose();
      parallax.dispose();
      resizeObserver.disconnect();
      disposeMeshes(scene);
      textures.dispose();
      environment.dispose();
      key.dispose();
      R.dispose();
      // A context that was already lost cannot be released again.
      if (!R.getContext().isContextLost()) R.forceContextLoss();
    },
  };
}
