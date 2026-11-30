import * as T from "three";

import { approach } from "../lib/scene-motion";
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
  const distance = Math.max(W / 2 / Math.tan(hf), H / 2 / Math.tan(vf));

  rig.updateMatrixWorld(true);

  const look = rig.localToWorld(w < 560 ? V(-1.45, 0.55, 0) : V(-1.75, 0.2, 0));

  cam.updateProjectionMatrix();

  return { distance, look };
}

export type Framing = ReturnType<typeof fitCamera>;

// Places the camera for a pointer position, from -1 to 1 on each axis, and for
// the progress of the introduction, from 0 to 1.
export function poseCamera(
  cam: T.PerspectiveCamera,
  { distance, look }: Framing,
  pointer: { x: number; y: number },
  intro: number,
) {
  const yaw = -pointer.x * 0.058 + (1 - intro) * 0.05;
  const pitch = pointer.y * 0.036 - (1 - intro) * 0.04;
  const direction = camDir.clone().applyAxisAngle(V(0, 1, 0), yaw);
  const right = V()
    .crossVectors(V(0, 1, 0), direction)
    .normalize();

  direction.applyAxisAngle(right, pitch);
  cam.position
    .copy(look)
    .addScaledVector(direction, distance * (1 + (1 - intro) * 0.08));
  cam.lookAt(look);
}

// Follows the mouse over the stage with some delay. Touch and pen are ignored.
export function createParallax(stage: HTMLElement) {
  const target = { x: 0, y: 0 };
  const current = { x: 0, y: 0 };
  const follow = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;

    const box = stage.getBoundingClientRect();

    target.x = ((event.clientX - box.left) / box.width) * 2 - 1;
    target.y = ((event.clientY - box.top) / box.height) * 2 - 1;
  };
  const center = () => {
    target.x = 0;
    target.y = 0;
  };

  stage.addEventListener("pointermove", follow);
  stage.addEventListener("pointerleave", center);

  return {
    advance(elapsedSeconds: number) {
      current.x = approach(current.x, target.x, 3.2, elapsedSeconds);
      current.y = approach(current.y, target.y, 3.2, elapsedSeconds);

      return current;
    },
    dispose() {
      stage.removeEventListener("pointermove", follow);
      stage.removeEventListener("pointerleave", center);
    },
  };
}
