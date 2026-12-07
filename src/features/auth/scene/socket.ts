import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import { PIN_Y } from "./constants";
import {
  add,
  alongX,
  circ,
  hexPts,
  loft,
  octPts,
  path,
  shape,
} from "./geometry";
import type { Point } from "./geometry";
import type { Materials } from "./materials";
import { bandGeometry, roundHex, subdivide } from "./socket-glow";
import type { Band } from "./socket-glow";

// Profile of the recess as [radius for hexPts, depth]. The crest at x = -0.03
// is the rim the plug body touches; nothing of the socket goes past it. The
// walls stay outside the nose of the plug (radius 0.578 down to x = 0.27).
type Step = readonly [number, number];

const LIP: Step[] = [
  [0.818, 0.001],
  [0.798, -0.022],
  [0.762, -0.022],
  [0.752, -0.03],
  [0.708, -0.03],
  [0.68, -0.008],
  [0.67, 0.02],
];
const WALL: Step[] = [
  [0.67, 0.02],
  [0.652, 0.028],
  [0.616, 0.268],
  [0.598, 0.301],
];

const srgb = (r: number, g: number, b: number) =>
  new T.Color().setRGB(r / 255, g / 255, b / 255, T.SRGBColorSpace);
const BLACK = new T.Color(0);
const smooth = (a: number, b: number, v: number) =>
  T.MathUtils.smoothstep(v, a, b);

// How lit the filament is around the recess: strong on the right and upper
// right, thin on the top and bottom, off on the left.
const litAt = ([x, y]: Point) => smooth(-0.72, 0.6, x + y * 0.2);
// A cool reflection on the side the filament does not reach.
const coolAt = ([x, y]: Point) => smooth(0.15, 0.95, -x * 0.9 + y * 0.35);

function profile(steps: Step[], shade: (x: number) => number) {
  const rings = steps.slice(1).map(([r1, x1], i) => {
    const [r0, x0] = steps[i]!;

    return loft(hexPts(1), r0, r1, x0, x1);
  });
  const positions = rings.flatMap((g) => [...g.attributes.position!.array]);
  const normals = rings.flatMap((g) => [...g.attributes.normal!.array]);
  const colors: number[] = [];

  for (let i = 0; i < positions.length; i += 3) {
    const k = shade(positions[i]!);

    colors.push(k, k, k);
  }
  rings.forEach((g) => g.dispose());

  const geometry = new T.BufferGeometry();

  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));

  return geometry;
}

const slab = (
  outline: Point[],
  recess: number,
  depth: number,
  bevelThickness: number,
  bevelSize: number,
) => {
  const s = shape(outline);

  s.holes.push(path(hexPts(recess)));

  return alongX(
    new T.ExtrudeGeometry(s, {
      depth,
      bevelThickness,
      bevelSize,
      bevelSegments: 1,
    }),
  );
};

function createFilament() {
  const amber = srgb(255, 134, 6);
  const hot = srgb(255, 232, 166);
  const dim = srgb(34, 44, 70);
  const band = (r: number, core: number): Band => ({
    points: roundHex(r),
    x: -0.0234,
    color: (d) => {
      const lit = litAt(d);
      const bright = amber.clone().lerp(hot, core * smooth(0.45, 1, lit));

      return dim.clone().lerp(bright, smooth(0, 0.62, lit));
    },
  });

  return bandGeometry([
    [band(0.763, 0), band(0.776, 1), band(0.786, 1), band(0.798, 0)],
  ]);
}

function createSpill() {
  const warm = srgb(255, 128, 8);
  const glow =
    (strength: number, floor = 0.04) =>
    (d: Point) =>
      warm
        .clone()
        .multiplyScalar(strength * (floor + (1 - floor) * litAt(d) ** 2));
  const none = () => BLACK;
  const ring = (r: number, x: number, color: Band["color"]): Band => ({
    // The halo stays on the front face of the plate.
    points: roundHex(r).map(([sx, sy]): Point => [
      sx,
      T.MathUtils.clamp(sy, -0.96, 0.96),
    ]),
    x,
    color,
  });
  const edge = (offset: number, x: number, k: number): Band => ({
    // Offset of the octagon of the plate: its chamfer grows by 0.586 of it.
    points: subdivide(
      octPts(0.97 + offset, 0.97 + offset, 0.3 + offset * 0.586),
    ),
    x,
    color: ([dx, dy]) => {
      const cool = srgb(96, 142, 214).multiplyScalar(
        smooth(0.1, 1, dy * 0.8 - dx * 0.55),
      );
      const low = srgb(190, 104, 34).multiplyScalar(smooth(0.55, 1, -dy) * 0.7);

      return cool.add(low).multiplyScalar(k);
    },
  });
  const cool = (k: number) => (d: Point) =>
    srgb(110, 150, 215).multiplyScalar(k * coolAt(d));

  return bandGeometry([
    // Around the filament, over the lip and the face of the plate.
    [
      ring(0.742, -0.03, none),
      ring(0.752, -0.03, glow(0.16)),
      ring(0.763, -0.0236, glow(0.9)),
    ],
    [
      ring(0.798, -0.0236, glow(1)),
      ring(0.822, -0.0014, glow(0.52)),
      ring(0.858, -0.0014, glow(0.25)),
      ring(0.915, -0.0014, glow(0.105)),
      ring(0.985, -0.0014, glow(0.035)),
      ring(1.06, -0.0014, none),
    ],
    // The thin cool line on the lip, opposite the filament.
    [
      ring(0.718, -0.03, none),
      ring(0.713, -0.03, cool(0.5)),
      ring(0.708, -0.03, none),
    ],
    // Warm bounce on the walls and on the bottom of the recess.
    [
      ring(0.668, 0.019, glow(0.34, 0)),
      ring(0.642, 0.09, glow(0.1, 0)),
      ring(0.62, 0.24, none),
    ],
    [
      ring(0.598, 0.3, glow(0.15, 0)),
      ring(0.53, 0.3, glow(0.05, 0)),
      // It ends before the holes.
      ring(0.466, 0.3, none),
    ],
    // The edge of the plate catching light.
    [
      edge(-0.006, -0.0012, 0),
      edge(0, -0.0014, 0.9),
      edge(0.012, 0.0138, 0.3),
      edge(0.03, 0.036, 0),
    ],
    // A fainter line where the chamfer meets the side of the plate.
    [edge(0.055, 0.0686, 0), edge(0.061, 0.075, 0.4), edge(0.062, 0.095, 0)],
  ]);
}

// The lit lower edge of each hole.
function createHoleGlints() {
  const light = srgb(112, 138, 190);
  const band = (y: number, r: number, x: number, k: number): Band => ({
    points: circ(0, 0, r, 32),
    x,
    color: ([dx, dy]) =>
      light.clone().multiplyScalar(k * smooth(0.1, 1, -dx * 0.6 - dy * 0.8)),
  });

  return [PIN_Y, -PIN_Y].map((y) =>
    bandGeometry([
      [
        band(y, 0.123, 0.3, 0),
        band(y, 0.114, 0.3, 0.75),
        band(y, 0.106, 0.3055, 0),
      ],
    ]).translate(0, y, 0),
  );
}

// One mesh, and one draw call, for parts that share a material.
function merge(parts: T.BufferGeometry[]) {
  const merged = mergeGeometries(parts);

  parts.forEach((part) => part.dispose());

  return merged;
}

// Origin: front face of the plate.
export function createSocket(rig: T.Object3D, M: Materials) {
  const sock = new T.Group();

  rig.add(sock);

  // Two tiers: the plate, and a wider seat against the column.
  add(
    slab(octPts(0.97, 0.97, 0.3), 0.768, 0.12, 0.075, 0.06).translate(
      0.075,
      0,
      0,
    ),
    [M.plate, M.plateSide],
    sock,
  );
  add(
    slab(octPts(1.035, 1.035, 0.322), 0.76, 0.115, 0.035, 0.03).translate(
      0.252,
      0,
      0,
    ),
    M.plateSeat,
    sock,
  );
  add(
    profile(LIP, () => 1),
    M.lip,
    sock,
    false,
  );
  // The walls darken towards the corner with the bottom.
  add(
    profile(WALL, (x) => 1 - 0.55 * smooth(0.03, 0.27, x)),
    M.cavity,
    sock,
    false,
  );

  const fs = shape(hexPts(0.6));

  fs.holes.push(path(circ(0, PIN_Y, 0.114)), path(circ(0, -PIN_Y, 0.114)));

  const fl = new T.ShapeGeometry(fs);

  fl.rotateY(-Math.PI / 2);
  fl.translate(0.3, 0, 0);
  add(fl, M.cavityFloor, sock, false);
  const holes = (make: () => T.BufferGeometry, x: number) =>
    merge([PIN_Y, -PIN_Y].map((y) => make().translate(x, y, 0)));

  // A countersink, the wall of each hole and its bottom.
  add(
    holes(
      () =>
        new T.CylinderGeometry(0.1, 0.114, 0.014, 32, 1, true).rotateZ(
          -Math.PI / 2,
        ),
      0.307,
    ),
    M.lip,
    sock,
    false,
  );
  add(
    holes(
      () =>
        new T.CylinderGeometry(0.1, 0.1, 0.066, 32, 1, true).rotateZ(
          -Math.PI / 2,
        ),
      0.347,
    ),
    M.holeWall,
    sock,
    false,
  );
  add(
    holes(() => new T.CircleGeometry(0.1, 32).rotateY(-Math.PI / 2), 0.372),
    M.hole,
    sock,
    false,
    false,
  );

  const filament = new T.MeshBasicMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    toneMapped: false,
  });
  const spill = new T.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
    toneMapped: false,
    // The painted light lies on the surfaces without ever standing proud.
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -4,
  });

  add(createFilament(), filament, sock, false, false);
  add(merge([createSpill(), ...createHoleGlints()]), spill, sock, false, false);

  return {
    group: sock,
    // The filament lights up with the other amber lines.
    setLineLevel(level: number, energy: number) {
      filament.color.setScalar(level * (1 + energy * 0.35));
      spill.color.setScalar(0.35 + 0.65 * level);
      spill.opacity = Math.min(1, 0.4 + 0.45 * level + 0.15 * energy);
    },
  };
}
