import * as T from "three";

import { floatPose } from "../lib/scene-motion";
import { IDLE_X } from "./constants";

// The inclination of the rest picture, as total angles of the plug.
const TWIST = 0.03;
const YAW = -0.045;
const PITCH = -0.09;
// Where the holes of the socket are: their center line, at the bottom of the
// recess.
const HOLE_X = 0.3;

// The plug is placed so that its axis, prolonged, reaches the middle of the two
// holes. Each pin then misses the center of its hole by less than 0.011: the
// nose tilt and the sideways turn hardly shorten the 0.6 between the pins.
const axis = new T.Vector3(1, 0, 0).applyEuler(new T.Euler(TWIST, YAW, PITCH));
const run = (HOLE_X - IDLE_X) / axis.x;
// The floating pose with no amplitude is the misalignment of the prototype.
const base = floatPose(0, 0);

// What the rest picture adds to the floating pose and to the targets of the two
// free points of the cable. All of it fades with the alignment, so the
// connected picture does not depend on these values.
export const REST_POSE = {
  y: -run * axis.y - base.y,
  z: -run * axis.z,
  twist: TWIST,
  yaw: YAW - base.yaw,
  pitch: PITCH - base.roll,
  // How much closer to the plug, and how much higher, the near free point of
  // the cable rests, and how far the far one moves.
  dragNearer: 0.47,
  dragY: -0.09,
  slackX: -0.26,
  slackY: -0.79,
};
