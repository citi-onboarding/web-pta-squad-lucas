import * as T from "three";
import { afterEach, describe, expect, it } from "vitest";

import { createParallax } from "../scene/camera";
import { createConnection } from "../scene/connection";
import { CONN_X, IDLE_X, PIN_Y, TH } from "../scene/constants";
import { createMotion } from "../scene/motion";

// The bottom of the recess, where the holes are, and their radius.
const HOLE_X = 0.3;
const HOLE_RADIUS = 0.1;
// How close each prolonged pin must come to its hole without floating.
const REST_MISS = 0.011;

const disposers: (() => void)[] = [];

afterEach(() => disposers.splice(0).forEach((dispose) => dispose()));

// The real motion of the scene with its real connection and parallax: none of
// them needs WebGL. Only what they move is a stand-in, an empty plug and an
// empty socket placed as the scene places them.
function buildScene() {
  const scene = new T.Scene();
  const rig = new T.Group();
  const plug = new T.Group();
  const sock = new T.Group();

  rig.rotation.y = TH;
  rig.add(plug, sock);
  scene.add(rig);

  const parallax = createParallax(document.createElement("section"));
  const connection = createConnection(scene, sock, new T.Texture());

  disposers.push(parallax.dispose, connection.dispose);

  const motion = createMotion({
    scene,
    plug,
    cam: new T.PerspectiveCamera(),
    key: new T.SpotLight(),
    sock,
    connection,
    parallax,
    amberLines: [],
    updateCable: () => {},
    updateArcs: () => {},
    introSeconds: 0,
  });
  const framing = { distance: 10, look: new T.Vector3() };

  return { plug, sock, connection, motion, framing };
}

// For each pin: how far its prolonged axis passes from the center of its hole,
// and the direction it points to, both as the socket sees them.
function aim(plug: T.Object3D, sock: T.Object3D) {
  return [PIN_Y, -PIN_Y].map((y) => {
    const at = (x: number) =>
      sock.worldToLocal(plug.localToWorld(new T.Vector3(x, y, 0)));
    const base = at(0);
    const direction = at(1).sub(base).normalize();
    const miss = new T.Vector3(HOLE_X, y, 0).sub(base).cross(direction);

    return {
      pin: y > 0 ? "upper" : "lower",
      miss: miss.length(),
      direction,
    };
  });
}

describe("pins at rest", () => {
  it("are aimed at the holes in the still picture, nose down", () => {
    const { plug, sock, motion, framing } = buildScene();

    motion.still(0, framing);

    for (const { pin, miss, direction } of aim(plug, sock)) {
      expect.soft(miss, `${pin} pin`).toBeLessThanOrEqual(REST_MISS);
      expect.soft(direction.y, `${pin} pin leans down`).toBeLessThan(0);
    }
  });

  it("stay aimed inside the holes while floating for a minute", () => {
    const { plug, sock, motion, framing } = buildScene();
    const worst = { upper: 0, lower: 0 };

    for (let frame = 0; frame <= 60 * 30; frame++) {
      motion.update(frame / 30, framing);

      for (const { pin, miss } of aim(plug, sock)) {
        const name = pin as keyof typeof worst;

        worst[name] = Math.max(worst[name], miss);
      }
    }

    expect.soft(worst.upper, "upper pin").toBeLessThanOrEqual(HOLE_RADIUS);
    expect.soft(worst.lower, "lower pin").toBeLessThanOrEqual(HOLE_RADIUS);
  });
});

// Regression coverage: what the rest pose must not change.
describe("rest pose limits", () => {
  it("rests at the same place along the socket axis", () => {
    const { plug, motion, framing } = buildScene();

    motion.still(0, framing);

    expect(plug.position.x).toBeCloseTo(IDLE_X, 10);
  });

  it.each([0, 1.3, 3.1, 5.2, 7.9])(
    "is gone 100 ms after an acceptance at %s s of floating",
    (acceptedAt) => {
      const { plug, connection, motion, framing } = buildScene();

      motion.update(acceptedAt, framing);
      connection.start(acceptedAt);

      for (let ms = 100; ms <= 600; ms += 10) {
        motion.update(acceptedAt + ms / 1000, framing);

        const offAxis = [
          plug.position.y,
          plug.position.z,
          plug.rotation.x,
          plug.rotation.y,
          plug.rotation.z,
        ];

        expect(Math.max(...offAxis.map(Math.abs)), `at ${ms} ms`).toBeCloseTo(
          0,
          10,
        );
      }

      expect(plug.position.x).toBeCloseTo(CONN_X, 10);
    },
  );
});
