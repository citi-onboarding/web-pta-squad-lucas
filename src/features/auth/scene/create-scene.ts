import * as T from "three";

import { reducedMotionQuery } from "../lib/prefers-reduced-motion";
import type { SceneController } from "../types/scene";
import { createArchitecture } from "./architecture";
import { createArcs } from "./arcs";
import { createCable } from "./cable";
import { createCamera, createParallax, fitCamera } from "./camera";
import { createConnection } from "./connection";
import { BG, TH } from "./constants";
import { createEnvironment } from "./environment";
import { createFrameLoop } from "./frame-loop";
import { V } from "./geometry";
import { createLights } from "./lights";
import { createMaterials } from "./materials";
import { createPlug } from "./plug";
import { createMotion } from "./motion";
import { createSocket } from "./socket";
import {
  createGlowTexture,
  createSurfaceTextures,
  createTextureFactory,
} from "./textures";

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
  options: { startsConnected?: boolean } = {},
): SceneController {
  const R = new T.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });

  try {
    return buildScene(R, stage, options);
  } catch (error) {
    // The static image takes over; the context must not outlive the scene.
    R.dispose();
    R.forceContextLoss();
    throw error;
  }
}

function buildScene(
  R: T.WebGLRenderer,
  stage: HTMLElement,
  { startsConnected = false }: { startsConnected?: boolean },
): SceneController {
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

  const socket = createSocket(rig, M);
  const sock = socket.group;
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
  const connection = createConnection(
    scene,
    sock,
    createGlowTexture(textures.tex),
    { startsConnected },
  );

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
  const motion = createMotion({
    scene,
    plug,
    cam,
    key,
    sock,
    connection,
    parallax,
    amberLines: [architecture, lights, socket],
    updateCable,
    updateArcs,
    // The return after sign-out shows the pull-back, not the introduction.
    introSeconds: startsConnected ? 10 : 0,
  });
  // Scene time, in real seconds since this point.
  const startedAt = performance.now();
  const sceneSeconds = (at = performance.now()) => (at - startedAt) / 1000;
  // With reduced motion the scene is drawn only when its content changes.
  const preference = window.matchMedia(reducedMotionQuery);
  let isStill = preference.matches;

  const draw = () => {
    if (isResized) {
      isResized = false;
      framing = measure();
    }
    if (isStill) motion.still(sceneSeconds(), framing);
    else motion.update(sceneSeconds(), framing);
    R.render(scene, cam);
  };

  if (isStill) motion.still(0, framing);
  else motion.update(0, framing);
  R.render(scene, cam);

  const loop = createFrameLoop(stage, draw);

  loop.setPaused(isStill);

  const followPreference = () => {
    isStill = preference.matches;
    loop.setPaused(isStill);
    if (isStill) draw();
  };

  preference.addEventListener("change", followPreference);

  let size = `${stage.clientWidth}x${stage.clientHeight}`;
  const resizeObserver = new ResizeObserver(() => {
    const next = `${stage.clientWidth}x${stage.clientHeight}`;

    // The first report repeats the size already drawn.
    if (next === size) return;

    size = next;
    isResized = true;
    // Resizing clears the canvas, so a still or running scene draws before the
    // paint. A suspended one waits for its next frame.
    if (isStill || loop.isRunning()) draw();
  });

  resizeObserver.observe(stage);

  return {
    setBusy: motion.setBusy,
    // Draws before returning, so the picture is ready before it is revealed.
    rewind(isConnected) {
      motion.rewind(sceneSeconds());
      connection.rewind(isConnected);
      parallax.rewind();
      // The element may have been resized while it was away.
      size = `${stage.clientWidth}x${stage.clientHeight}`;
      isResized = true;
      isStill = preference.matches;
      loop.setPaused(isStill);
      draw();
    },
    connect(connectedAt) {
      connection.start(sceneSeconds(connectedAt));
    },
    reset() {
      connection.reset(sceneSeconds());
    },
    contactPoint() {
      cam.updateMatrixWorld();

      const point = sock.localToWorld(V(-0.05, 0, 0)).project(cam);
      const box = stage.getBoundingClientRect();

      return {
        x: box.left + ((point.x + 1) / 2) * box.width,
        y: box.top + ((1 - point.y) / 2) * box.height,
      };
    },
    isDrawable: () => !R.getContext().isContextLost(),
    dispose() {
      loop.dispose();
      preference.removeEventListener("change", followPreference);
      parallax.dispose();
      connection.dispose();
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
