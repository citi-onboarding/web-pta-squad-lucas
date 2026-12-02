import * as T from "three";

import { hexPts } from "./geometry";
import type { Point } from "./geometry";

// The painted light of the socket: thin bands that follow an outline, with one
// color per vertex. `x` is the depth of a band edge along the connection axis.
export type Band = {
  points: Point[];
  x: number;
  color: (direction: Point) => T.Color;
};

const CORNER = 0.014;
const EDGE_STEPS = 10;
const CORNER_STEPS = 5;

// A hexagon from hexPts with slightly rounded corners, always sampled with the
// same count so that any two radii can be joined.
export function roundHex(r: number) {
  const corners = hexPts(r);
  const points: Point[] = [];
  const mix = (a: Point, b: Point, k: number): Point => [
    a[0] + (b[0] - a[0]) * k,
    a[1] + (b[1] - a[1]) * k,
  ];

  corners.forEach((corner, i) => {
    const before = corners[(i + 5) % 6]!;
    const after = corners[(i + 1) % 6]!;
    const from = mix(corner, before, CORNER);
    const to = mix(corner, after, CORNER);

    for (let k = 0; k <= CORNER_STEPS; k++) {
      const u = k / CORNER_STEPS;

      points.push(mix(mix(from, corner, u), mix(corner, to, u), u));
    }

    const next = mix(after, corner, CORNER);

    for (let k = 1; k < EDGE_STEPS; k++) {
      points.push(mix(to, next, k / EDGE_STEPS));
    }
  });

  return points;
}

// Subdivides each side of a closed outline, so that colors can vary along it.
export const subdivide = (corners: Point[], steps = EDGE_STEPS) =>
  corners.flatMap((a, i) => {
    const b = corners[(i + 1) % corners.length]!;

    return Array.from({ length: steps }, (_, k): Point => [
      a[0] + ((b[0] - a[0]) * k) / steps,
      a[1] + ((b[1] - a[1]) * k) / steps,
    ]);
  });

// Joins each strip of bands into one geometry. A profile point (sx, sy)
// becomes (z = -sx, y = sy), as in alongX. The direction given to the colors
// points from the center to the vertex, with +x to the right of the screen.
export function bandGeometry(strips: Band[][]) {
  const positions: number[] = [];
  const colors: number[] = [];
  const vertex = (band: Band, i: number) => {
    const [sx, sy] = band.points[i % band.points.length]!;
    const length = Math.hypot(sx, sy) || 1;
    const color = band.color([-sx / length, sy / length]);

    positions.push(band.x, sy, -sx);
    colors.push(color.r, color.g, color.b);
  };

  for (const bands of strips) {
    for (let b = 0; b + 1 < bands.length; b++) {
      const near = bands[b]!;
      const far = bands[b + 1]!;

      for (let i = 0; i < near.points.length; i++) {
        vertex(near, i);
        vertex(far, i);
        vertex(far, i + 1);
        vertex(near, i);
        vertex(far, i + 1);
        vertex(near, i + 1);
      }
    }
  }

  const geometry = new T.BufferGeometry();

  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));

  return geometry;
}
