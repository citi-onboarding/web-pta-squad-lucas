import * as T from "three";

import { createDischargeSchedule } from "../lib/discharge-schedule";
import { calmFloat, floatPose, introAt } from "../lib/scene-motion";
import type { SceneController } from "../types/scene";
import { createArchitecture } from "./architecture";
import { createArcs } from "./arcs";
import { createCable } from "./cable";
import { createCamera, createParallax, fitCamera, poseCamera } from "./camera";
import { BG, IDLE_X, TH } from "./constants";
import { createEnvironment } from "./environment";
import { createFrameLoop } from "./frame-loop";
import { V } from "./geometry";
import { createLights } from "./lights";
import { createMaterials } from "./materials";
import { createPlug } from "./plug";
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
  const discharges = createDischargeSchedule(Math.random);
  const measure = () => {
    const w = stage.clientWidth || 1;
    const h = stage.clientHeight || 1;

    R.setSize(w, h, false);

    return fitCamera(cam, rig, w, h);
  };
  let framing = measure();
  let isResized = false;
  let isBusy = false;
  let floatAmplitude = 1;
  // Scene time, in real seconds since this point.
  const startedAt = performance.now();
  let seconds = 0;

  // Moves everything to a point in time. Nothing is drawn here.
  const update = (now: number) => {
    const elapsed = now - seconds;

    seconds = now;
    floatAmplitude = calmFloat(floatAmplitude, isBusy, elapsed);

    const pose = floatPose(seconds, floatAmplitude);

    plug.position.set(IDLE_X + pose.x, pose.y, 0);
    plug.rotation.set(0, pose.yaw, pose.roll);
    scene.updateMatrixWorld(true);
    updateCable(plug, elapsed);

    const intro = introAt(seconds);

    architecture.setLineLevel(intro.lights);
    lights.setLineLevel(intro.lights);
    updateArcs(elapsed, discharges.due(seconds, isBusy));
    poseCamera(cam, framing, parallax.advance(elapsed), intro.camera);
    key.target.position.copy(plug.localToWorld(V(-1, 0, 0)));
  };
  const draw = () => {
    if (isResized) {
      isResized = false;
      framing = measure();
    }
    update((performance.now() - startedAt) / 1000);
    R.render(scene, cam);
  };

  update(0);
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
    setBusy(on) {
      isBusy = on;
    },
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
