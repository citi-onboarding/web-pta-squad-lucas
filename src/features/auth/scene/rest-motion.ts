import type * as T from "three";

import { createDischargeSchedule } from "../lib/discharge-schedule";
import { calmFloat, floatPose, introAt } from "../lib/scene-motion";
import { poseCamera } from "./camera";
import type { createParallax, Framing } from "./camera";
import { IDLE_X } from "./constants";
import { V } from "./geometry";

type RestMotionParts = {
  scene: T.Scene;
  plug: T.Object3D;
  cam: T.PerspectiveCamera;
  key: T.SpotLight;
  parallax: ReturnType<typeof createParallax>;
  // The column and the lights each have amber lines that light up.
  amberLines: { setLineLevel: (level: number) => void }[];
  updateCable: (plug: T.Object3D, elapsedSeconds: number) => void;
  updateArcs: (elapsedSeconds: number, starting: number) => void;
};

// The motion of the scene while the plug is apart from the socket.
export function createRestMotion({
  scene,
  plug,
  cam,
  key,
  parallax,
  amberLines,
  updateCable,
  updateArcs,
}: RestMotionParts) {
  const discharges = createDischargeSchedule(Math.random);
  let isBusy = false;
  let floatAmplitude = 1;
  let seconds = 0;

  return {
    setBusy(on: boolean) {
      isBusy = on;
    },
    // Moves everything to a scene time, in seconds. Nothing is drawn here.
    update(now: number, framing: Framing) {
      const elapsed = now - seconds;

      seconds = now;
      floatAmplitude = calmFloat(floatAmplitude, isBusy, elapsed);

      const pose = floatPose(seconds, floatAmplitude);

      plug.position.set(IDLE_X + pose.x, pose.y, 0);
      plug.rotation.set(0, pose.yaw, pose.roll);
      scene.updateMatrixWorld(true);
      updateCable(plug, elapsed);

      const intro = introAt(seconds);

      amberLines.forEach((lines) => lines.setLineLevel(intro.lights));
      updateArcs(elapsed, discharges.due(seconds, isBusy));
      poseCamera(cam, framing, parallax.advance(elapsed), intro.camera);
      key.target.position.copy(plug.localToWorld(V(-1, 0, 0)));
    },
  };
}
