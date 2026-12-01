import * as T from "three";

import { octPts } from "./geometry";
import type { Point } from "./geometry";

// One cross section: depth along the connection axis, half width (z), half
// height (y) and corner cut of an octagon.
export type Station = [x: number, hw: number, hh: number, c: number];

// No section is larger than the body of the prototype (0.72 by 0.8), and the
// first one is its front face. Behind the main section every measure shrinks
// by the same share, so the eight rear facets stay flat.
export const STATIONS: Record<"body" | "collar", Station[]> = {
  body: [
    [-0.3, 0.66, 0.74, 0.24],
    [-0.355, 0.72, 0.8, 0.265],
    // A shallow groove separates the front tier.
    [-0.478, 0.72, 0.8, 0.265],
    [-0.498, 0.668, 0.744, 0.25],
    [-0.522, 0.668, 0.744, 0.25],
    [-0.548, 0.69, 0.765, 0.262],
    [-1.22, 0.69, 0.765, 0.262],
    [-1.94, 0.476, 0.528, 0.181],
  ],
  collar: [
    [-1.92, 0.47, 0.522, 0.18],
    [-1.955, 0.49, 0.545, 0.188],
    [-2.08, 0.49, 0.545, 0.188],
    [-2.19, 0.405, 0.45, 0.155],
  ],
};

// How far from an edge its rounding starts, and in how many steps it turns.
const ROUND_ALONG = 0.03;
const ROUND_AROUND = 0.05;
const STEPS_ALONG = 3;
const STEPS_AROUND = 4;
// Faces that meet at a wider angle than this keep a hard edge.
const CREASE = Math.cos((50 * Math.PI) / 180);

const quadratic = (a: number, b: number, c: number, u: number) =>
  (1 - u) ** 2 * a + 2 * u * (1 - u) * b + u ** 2 * c;

// Replaces each station, but the outer ones, by a short curve. The curve stays
// inside the hull of the sharp profile.
function rounded(stations: Station[], cap: boolean) {
  const [x, hw, hh, c] = stations[0]!;
  // A virtual section on the front cap, so that its rim is rounded too.
  const inner: Station = [x, hw - 0.2, hh - 0.2, c];
  const all = cap ? [inner, ...stations] : stations;
  const out: Station[] = [];

  all.forEach((station, i) => {
    const before = all[i - 1];
    const after = all[i + 1];

    if (!before || !after) {
      if (!(cap && i === 0)) out.push(station);

      return;
    }

    const toward = (other: Station) => {
      const length = Math.hypot(
        other[0] - station[0],
        other[1] - station[1],
        other[2] - station[2],
      );
      const k = Math.min(ROUND_ALONG / length, 0.4);

      return station.map((v, j) => v + (other[j]! - v) * k) as Station;
    };
    const from = toward(before);
    const to = toward(after);

    for (let s = 0; s <= STEPS_ALONG; s++) {
      out.push(
        station.map((v, j) =>
          quadratic(from[j]!, v, to[j]!, s / STEPS_ALONG),
        ) as Station,
      );
    }
  });

  return out;
}

// The octagon of a station with rounded corners. Corner `i` takes the points
// from i * (STEPS_AROUND + 1) on.
function ring([x, hw, hh, c]: Station) {
  const corners = octPts(hw, hh, c);

  return corners.flatMap(([sx, sy], i) => {
    const toward = ([ox, oy]: Point) => {
      const k = Math.min(ROUND_AROUND / Math.hypot(ox - sx, oy - sy), 0.45);

      return [sx + (ox - sx) * k, sy + (oy - sy) * k] as const;
    };
    const from = toward(corners[(i + 7) % 8]!);
    const to = toward(corners[(i + 1) % 8]!);

    return Array.from({ length: STEPS_AROUND + 1 }, (_, s) => {
      const u = s / STEPS_AROUND;

      // Mapped as in alongX.
      return new T.Vector3(
        x,
        quadratic(from[1], sy, to[1], u),
        -quadratic(from[0], sx, to[0], u),
      );
    });
  });
}

export const RING_STEPS = STEPS_AROUND + 1;

export const surface = (stations: Station[], cap: boolean) =>
  rounded(stations, cap).map(ring);

// The flat flank that carries the chevron: the straight run of the sides 2 and
// 6 of the octagon along the main section, left open in the body.
const MAIN = surface(STATIONS.body, true);
const isMain = ([x, hw]: Station) => Math.abs(hw - 0.69) < 1e-9 && x < -0.55;
const mainRings = rounded(STATIONS.body, true)
  .map((station, i) => ({ station, i }))
  .filter(({ station }) => isMain(station));
const first = mainRings[0]!.i;
// The two ends of the straight run along the axis.
const FLANK_RING = mainRings.findIndex(
  ({ station }, k) => station[0] - (mainRings[k + 1]?.station[0] ?? 0) > 0.3,
);
const flankFrom = first + FLANK_RING;
const nearPoint = MAIN[flankFrom]![2 * RING_STEPS + STEPS_AROUND]!;
const farPoint = MAIN[flankFrom + 1]![3 * RING_STEPS]!;
const halfHeight = Math.abs(nearPoint.y);

export const SIDE = {
  z: 0.69,
  recess: 0.045,
  outline: [
    [farPoint.x, -halfHeight],
    [nearPoint.x, -halfHeight],
    [nearPoint.x, halfHeight],
    [farPoint.x, halfHeight],
  ] as Point[],
};

const CW = 0.43;
const CH = 0.64;
const CT = 0.17;
export const CHEVRON_X = -0.89;

export const CHEVRON: Point[] = (
  [
    [-CW / 2, CH / 2],
    [-CW / 2 + CT, CH / 2],
    [CW / 2, 0],
    [-CW / 2 + CT, -CH / 2],
    [-CW / 2, -CH / 2],
    [CW / 2 - CT, 0],
  ] as Point[]
).map(([x, y]): Point => [x + CHEVRON_X, y]);

// A solid through the stations with rounded edges, wound outwards. The normals
// are weighted by area, so the broad faces stay flat and only the narrow
// rounded strips turn; wide angles keep a hard edge.
export function facets(
  stations: Station[],
  {
    frontCap = false,
    backCap = false,
    openFlanks = false,
  }: { frontCap?: boolean; backCap?: boolean; openFlanks?: boolean } = {},
) {
  type Face = {
    corners: T.Vector3[];
    normal: T.Vector3;
    area: number;
    isHidden: boolean;
  };
  const faces: Face[] = [];
  const rings = surface(stations, frontCap);
  const edge = new T.Vector3();
  const out = new T.Vector3();
  const triangle = (
    a: T.Vector3,
    b: T.Vector3,
    c: T.Vector3,
    axis: number,
    isHidden = false,
  ) => {
    const normal = new T.Vector3()
      .subVectors(c, b)
      .cross(edge.subVectors(a, b));
    const area = normal.length();

    if (area < 1e-10) return;

    // Caps face along the axis; the sides face away from it.
    if (axis) out.set(axis, 0, 0);
    else out.set(0, (a.y + b.y + c.y) / 3, (a.z + b.z + c.z) / 3);

    const isInward = normal.dot(out) < 0;

    normal.normalize();
    if (isInward) normal.negate();
    faces.push({
      corners: isInward ? [a, c, b] : [a, b, c],
      normal,
      area,
      isHidden,
    });
  };

  for (let s = 0; s + 1 < rings.length; s++) {
    const near = rings[s]!;
    const far = rings[s + 1]!;

    for (let i = 0; i < near.length; i++) {
      const j = (i + 1) % near.length;
      const isFlank =
        openFlanks &&
        s === flankFrom &&
        [2, 6].some((k) => i === k * RING_STEPS + STEPS_AROUND);

      triangle(near[i]!, near[j]!, far[j]!, 0, isFlank);
      triangle(near[i]!, far[j]!, far[i]!, 0, isFlank);
    }
  }

  const cap = (points: T.Vector3[], axis: number) => {
    for (let i = 1; i + 1 < points.length; i++) {
      triangle(points[0]!, points[i]!, points[i + 1]!, axis);
    }
  };

  if (frontCap) cap(rings[0]!, 1);
  if (backCap) cap(rings[rings.length - 1]!, -1);

  const key = (p: T.Vector3) =>
    `${p.x.toFixed(5)},${p.y.toFixed(5)},${p.z.toFixed(5)}`;
  const around = new Map<string, Face[]>();

  for (const face of faces) {
    for (const p of face.corners) {
      const at = key(p);

      around.set(at, [...(around.get(at) ?? []), face]);
    }
  }

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];

  for (const face of faces) {
    if (face.isHidden) continue;

    const n = face.normal;
    const ax = Math.abs(n.x);
    const ay = Math.abs(n.y);
    const az = Math.abs(n.z);

    for (const p of face.corners) {
      const sum = new T.Vector3();

      for (const other of around.get(key(p))!) {
        if (other.normal.dot(n) < CREASE) continue;
        sum.addScaledVector(other.normal, other.area ** 2);
      }
      sum.normalize();
      positions.push(p.x, p.y, p.z);
      normals.push(sum.x, sum.y, sum.z);

      const [u, v] =
        ax > ay && ax > az ? [p.z, p.y] : ay > az ? [p.x, p.z] : [p.x, p.y];

      uvs.push(u * 0.22, v * 0.22);
    }
  }

  const geometry = new T.BufferGeometry();

  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));

  return geometry;
}
