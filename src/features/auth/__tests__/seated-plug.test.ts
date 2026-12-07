import * as T from "three";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { CONN_X, PIN_R, PIN_Y } from "../scene/constants";
import type { Materials } from "../scene/materials";
import { createPlug } from "../scene/plug";
import { createSocket } from "../scene/socket";

// Regression coverage of the mechanical contract, read from the real geometry:
// the connected plug against the socket, in the coordinates of the socket.
const RIM = -0.03;
// The nose: a hexagon from hexPts(0.56) grown by its bevel of 0.015.
const NOSE_APOTHEM = 0.56 * Math.cos(Math.PI / 6) + 0.015;
const NOSE_TIP = CONN_X;
const PIN_TIP = CONN_X + 0.775;
// The collar at the root of each pin.
const COLLAR_RADIUS = 0.1;
// Vertices are stored in single precision.
const EPSILON = 1e-5;

// How far a point is from the axis, as the apothem of the hexagon through it,
// with the orientation of hexPts mapped by alongX.
const hexReach = ({ y, z }: T.Vector3) =>
  Math.max(
    ...[0, 60, 120].map((degrees) => {
      const angle = T.MathUtils.degToRad(degrees);

      return Math.abs(z * Math.cos(angle) + y * Math.sin(angle));
    }),
  );
const fromPin = ({ y, z }: T.Vector3) => Math.hypot(Math.abs(y) - PIN_Y, z);

const geometries: T.BufferGeometry[] = [];

// Materials play no part in the geometry, and real ones need a canvas.
const materials = new Proxy({} as Materials, {
  get: () => new T.MeshBasicMaterial(),
});

function verticesOf(
  build: (parent: T.Object3D) => unknown,
  offsetX: number,
): T.Vector3[] {
  const parent = new T.Group();
  const points: T.Vector3[] = [];

  build(parent);
  parent.position.x = offsetX;
  parent.updateMatrixWorld(true);
  parent.traverse((object) => {
    if (!(object instanceof T.Mesh)) return;

    const position = object.geometry.getAttribute("position");

    geometries.push(object.geometry);
    for (let i = 0; i < position.count; i++) {
      points.push(
        new T.Vector3()
          .fromBufferAttribute(position, i)
          .applyMatrix4(object.matrixWorld),
      );
    }
  });

  return points;
}

let plug: T.Vector3[];
let socket: T.Vector3[];

beforeAll(() => {
  plug = verticesOf((parent) => createPlug(parent, materials), CONN_X);
  socket = verticesOf((parent) => createSocket(parent, materials), 0);
});

afterAll(() => geometries.splice(0).forEach((geometry) => geometry.dispose()));

const lowest = (values: number[]) => values.reduce((a, b) => Math.min(a, b));
const highest = (values: number[]) => values.reduce((a, b) => Math.max(a, b));

describe("plug seated in the socket", () => {
  it("has nothing of the socket in front of the rim", () => {
    expect(lowest(socket.map(({ x }) => x))).toBeCloseTo(RIM, 5);
  });

  it("touches the rim with the body, and passes it only with nose and pins", () => {
    const isNoseOrPin = (point: T.Vector3) =>
      hexReach(point) <= NOSE_APOTHEM + EPSILON ||
      fromPin(point) <= COLLAR_RADIUS + EPSILON;
    const rest = plug.filter((point) => !isNoseOrPin(point));

    expect(highest(rest.map(({ x }) => x))).toBeCloseTo(RIM, 5);
  });

  it("leaves room for the nose in the recess", () => {
    const besideTheNose = socket.filter(({ x }) => x <= NOSE_TIP + EPSILON);

    expect(lowest(besideTheNose.map(hexReach))).toBeGreaterThan(NOSE_APOTHEM);
  });

  it("goes past the nose only with the two pins, at their places", () => {
    // Beyond the collars at the root of the pins.
    const pins = plug.filter(({ x }) => x > NOSE_TIP + 0.03);

    expect(highest(pins.map(fromPin))).toBeLessThanOrEqual(PIN_R + EPSILON);
    expect(highest(pins.map(({ x }) => x))).toBeCloseTo(PIN_TIP, 5);
    expect(pins.some(({ y }) => y > 0)).toBe(true);
    expect(pins.some(({ y }) => y < 0)).toBe(true);
  });
});
