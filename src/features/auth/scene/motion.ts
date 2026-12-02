import type * as T from "three";

import { createDischargeSchedule } from "../lib/discharge-schedule";
import { calmFloat, floatPose, introAt } from "../lib/scene-motion";
import { poseCamera } from "./camera";
import type { createParallax, Framing } from "./camera";
import type { createConnection } from "./connection";
import { CONN_X, IDLE_X } from "./constants";
import { V } from "./geometry";
import { REST_POSE } from "./rest-pose";

type MotionParts = {
  scene: T.Scene;
  plug: T.Object3D;
  cam: T.PerspectiveCamera;
  key: T.SpotLight;
  sock: T.Object3D;
  connection: ReturnType<typeof createConnection>;
  parallax: ReturnType<typeof createParallax>;
  // The column and the lights each have amber lines that light up.
  amberLines: { setLineLevel: (level: number, energy: number) => void }[];
  updateCable: (
    plug: T.Object3D,
    elapsedSeconds: number,
    restShare: number,
  ) => void;
  updateArcs: (
    elapsedSeconds: number,
    starting: number,
    isContact: boolean,
  ) => void;
  // How much of the introduction has already passed when the scene starts.
  introSeconds: number;
};

// Long enough for the springs to settle and for any discharge to end.
const SETTLED_SECONDS = 10;

// The motion of the scene: at rest and, once accepted, through the connection.
export function createMotion({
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
  introSeconds,
}: MotionParts) {
  const discharges = createDischargeSchedule(Math.random);
  let isBusy = false;
  let floatAmplitude = 1;
  let seconds = 0;
  let introOffset = introSeconds;

  const place = (
    { blend, insertion }: { blend: number; insertion: number },
    float: ReturnType<typeof floatPose>,
    elapsed: number,
  ) => {
    // The floating and the rest misalignment fade out as the pins align.
    const x = IDLE_X + (CONN_X - IDLE_X) * insertion;

    plug.position.set(
      x + float.x * blend,
      (float.y + REST_POSE.y) * blend,
      REST_POSE.z * blend,
    );
    plug.rotation.set(
      REST_POSE.twist * blend,
      (float.yaw + REST_POSE.yaw) * blend,
      (float.roll + REST_POSE.pitch) * blend,
    );
    scene.updateMatrixWorld(true);
    updateCable(plug, elapsed, blend);
  };
  const frame = (
    framing: Framing,
    pointer: { x: number; y: number },
    intro: number,
    push: number,
  ) => {
    poseCamera(
      cam,
      framing,
      pointer,
      intro,
      push,
      sock.localToWorld(V(-0.6, 0, 0)),
    );
    key.target.position.copy(plug.localToWorld(V(-1, 0, 0)));
  };

  return {
    // For a scene shown again at a later scene time: nothing of the time away
    // is replayed, and the introduction has passed.
    rewind(now: number) {
      isBusy = false;
      floatAmplitude = 1;
      seconds = now;
      introOffset = SETTLED_SECONDS;
    },
    setBusy(on: boolean) {
      isBusy = on;
    },
    // Moves everything to a scene time, in seconds. Nothing is drawn here.
    update(now: number, framing: Framing) {
      const elapsed = now - seconds;

      seconds = now;
      floatAmplitude = calmFloat(floatAmplitude, isBusy, elapsed);

      const state = connection.at(seconds);

      place(state, floatPose(seconds, floatAmplitude), elapsed);

      const intro = introAt(seconds + introOffset);

      amberLines.forEach((lines) =>
        lines.setLineLevel(intro.lights, state.energy),
      );
      // Idle discharges only while the plug is apart.
      updateArcs(
        elapsed,
        state.isApart ? discharges.due(seconds, isBusy) : 0,
        state.isContact,
      );
      frame(
        framing,
        parallax.advance(elapsed, state.isFollowing),
        intro.camera,
        state.push,
      );
    },
    // The picture shown with reduced motion: nothing floats, follows or sparks.
    still(now: number, framing: Framing) {
      seconds = now;
      floatAmplitude = 0;

      const pose = connection.still();

      place(pose, floatPose(seconds, 0), SETTLED_SECONDS);

      const energy = pose.insertion;

      amberLines.forEach((lines) => lines.setLineLevel(1, energy));
      // The first pass ends the discharges, the second puts their light out.
      updateArcs(SETTLED_SECONDS, 0, false);
      updateArcs(SETTLED_SECONDS, 0, false);
      frame(framing, parallax.advance(SETTLED_SECONDS, false), 1, pose.push);
    },
  };
}
