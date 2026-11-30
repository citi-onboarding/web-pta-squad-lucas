import type * as T from "three";

import { createDischargeSchedule } from "../lib/discharge-schedule";
import { calmFloat, floatPose, introAt } from "../lib/scene-motion";
import { poseCamera } from "./camera";
import type { createParallax, Framing } from "./camera";
import type { createConnection } from "./connection";
import { CONN_X, IDLE_X } from "./constants";
import { V } from "./geometry";

type RestMotionParts = {
  scene: T.Scene;
  plug: T.Object3D;
  cam: T.PerspectiveCamera;
  key: T.SpotLight;
  sock: T.Object3D;
  connection: ReturnType<typeof createConnection>;
  parallax: ReturnType<typeof createParallax>;
  // The column and the lights each have amber lines that light up.
  amberLines: { setLineLevel: (level: number, energy: number) => void }[];
  updateCable: (plug: T.Object3D, elapsedSeconds: number) => void;
  updateArcs: (
    elapsedSeconds: number,
    starting: number,
    isContact: boolean,
  ) => void;
};

// The motion of the scene: at rest and, once accepted, through the connection.
export function createRestMotion({
  scene,
  plug,
  cam,
  key,
  sock,
  connection,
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
      const { blend, insertion, push, isConnecting, isContact, energy } =
        connection.at(seconds);
      // The floating and the rest misalignment fade out as the pins align.
      const x = IDLE_X + (CONN_X - IDLE_X) * insertion;

      plug.position.set(x + pose.x * blend, pose.y * blend, 0);
      plug.rotation.set(0, pose.yaw * blend, pose.roll * blend);
      scene.updateMatrixWorld(true);
      updateCable(plug, elapsed);

      const intro = introAt(seconds);

      amberLines.forEach((lines) => lines.setLineLevel(intro.lights, energy));
      // No idle discharge once the connection has started.
      updateArcs(
        elapsed,
        isConnecting ? 0 : discharges.due(seconds, isBusy),
        isContact,
      );
      poseCamera(
        cam,
        framing,
        parallax.advance(elapsed, !isConnecting),
        intro.camera,
        push,
        sock.localToWorld(V(-0.6, 0, 0)),
      );
      key.target.position.copy(plug.localToWorld(V(-1, 0, 0)));
    },
  };
}
