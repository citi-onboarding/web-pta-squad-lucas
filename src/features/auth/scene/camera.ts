import * as T from "three";

import { V } from "./geometry";

const camDir = V(-0.05, 0.085, 1).normalize();

export function createCamera() {
  return new T.PerspectiveCamera(30, 1, 0.1, 100);
}

// Frames the plug and the socket in a stage of the given size.
export function fitCamera(
  cam: T.PerspectiveCamera,
  rig: T.Object3D,
  w: number,
  h: number,
) {
  cam.aspect = w / h;

  const vf = (cam.fov * Math.PI) / 360;
  const hf = Math.atan(Math.tan(vf) * cam.aspect);
  const W = 7.1;
  const H = 5.1;
  const camDist = Math.max(W / 2 / Math.tan(hf), H / 2 / Math.tan(vf));

  rig.updateMatrixWorld(true);

  const camLook = rig.localToWorld(
    w < 560 ? V(-1.45, 0.55, 0) : V(-1.75, 0.2, 0),
  );

  cam.updateProjectionMatrix();
  cam.position.copy(camLook).addScaledVector(camDir, camDist);
  cam.lookAt(camLook);
}
