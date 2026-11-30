import * as T from "three";

import type { SceneController } from "../types/scene";
import { createArchitecture } from "./architecture";
import { createCable } from "./cable";
import { createCamera, fitCamera } from "./camera";
import { BG, IDLE_X, TH } from "./constants";
import { createEnvironment } from "./environment";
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

// Builds the scene in its rest pose and draws it. There is no animation loop:
// it draws again only when the stage changes size.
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

  createSocket(rig, M);
  createArchitecture(scene, rig, textures.tex, environment.texture);

  const { key } = createLights(scene, rig);
  const restCable = createCable(scene, M.cable);

  // Rest pose: the prototype's still pose, with its slight misalignment.
  plug.position.set(IDLE_X, 0.07, 0);
  plug.rotation.set(0, -0.035, 0.025);
  scene.updateMatrixWorld(true);
  restCable(plug);
  key.target.position.copy(plug.localToWorld(V(-1, 0, 0)));

  const cam = createCamera();
  const draw = () => {
    const w = stage.clientWidth || 1;
    const h = stage.clientHeight || 1;

    R.setSize(w, h, false);
    fitCamera(cam, rig, w, h);
    R.render(scene, cam);
  };
  const resizeObserver = new ResizeObserver(draw);

  draw();
  resizeObserver.observe(stage);

  return {
    dispose() {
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
