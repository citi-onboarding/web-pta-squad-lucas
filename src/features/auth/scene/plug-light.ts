import * as T from "three";

import {
  CHEVRON,
  CHEVRON_X,
  RING_STEPS,
  SIDE,
  STATIONS,
  surface,
} from "./plug-shape";

const srgb = (r: number, g: number, b: number) =>
  new T.Color().setRGB(r / 255, g / 255, b / 255, T.SRGBColorSpace);
const BLACK = new T.Color(0);

// The painted light of the plug: bands that lie on its facets, never above
// them, drawn additively in a single mesh.
export function createPlugLight(plug: T.Object3D) {
  const positions: number[] = [];
  const colors: number[] = [];
  type Lit = [point: T.Vector3, color: T.Color];
  const quad = (a: Lit, b: Lit, c: Lit, d: Lit) => {
    for (const [point, color] of [a, b, c, a, c, d]) {
      positions.push(point.x, point.y, point.z);
      colors.push(color.r, color.g, color.b);
    }
  };
  const rings = surface(STATIONS.body, true);
  // How strong the light is at a depth, interpolated between these marks.
  const fade = (marks: [x: number, k: number][], x: number) => {
    const i = marks.findIndex(([at]) => x >= at);

    if (i === 0) return marks[0]![1];
    if (i < 0) return marks[marks.length - 1]![1];

    const [x0, k0] = marks[i - 1]!;
    const [x1, k1] = marks[i]!;

    return k0 + ((x - x0) / (x1 - x0)) * (k1 - k0);
  };
  // A band along the rounded edge at corner `edge`, spreading over the facet
  // towards `neighbor` by the given shares of it. It uses the very points of
  // the surface of the body.
  const along = (
    edge: number,
    neighbor: number,
    stops: [share: number, color: T.Color][],
    marks: [x: number, k: number][],
  ) => {
    const middle = Math.floor(RING_STEPS / 2);
    const point = (at: number, share: number) =>
      rings[at]![edge * RING_STEPS + middle]!.clone().lerp(
        rings[at]![neighbor * RING_STEPS + middle]!,
        share,
      );
    // Towards the next corner the band first turns around the rounding.
    const turn = neighbor === (edge + 1) % 8 ? 1 : -1;
    const path = (at: number) => {
      const ring = rings[at]!;
      const start = edge * RING_STEPS + middle;
      const rounding = Array.from(
        { length: middle + 1 },
        (_, k) => ring[(start + turn * k + ring.length) % ring.length]!,
      );

      return [...rounding, point(at, 0.2), point(at, 0.42)];
    };
    // One color per step of the path: crest, rounding, spill, nothing.
    const colorAt = (k: number) => stops[Math.min(stops.length - 1, k)]![1];

    for (let s = 0; s + 1 < rings.length; s++) {
      const near = path(s);
      const far = path(s + 1);
      const lit = (p: T.Vector3, k: number): Lit => [
        p,
        colorAt(k).clone().multiplyScalar(fade(marks, p.x)),
      ];

      for (let k = 0; k + 1 < near.length; k++) {
        quad(
          lit(near[k]!, k),
          lit(far[k]!, k),
          lit(far[k + 1]!, k + 1),
          lit(near[k + 1]!, k + 1),
        );
      }
    }
  };
  const bands = (colors: T.Color[]) =>
    colors.map((color, i): [number, T.Color] => [i, color]);
  // A soft warmth under the rear half and a faint sheen on the top edges.
  const bottom = bands([
    srgb(112, 74, 22),
    srgb(88, 52, 8),
    srgb(58, 30, 0),
    srgb(24, 12, 0),
    BLACK,
  ]);
  const top = bands([srgb(56, 42, 26), srgb(34, 24, 12), BLACK, BLACK, BLACK]);
  const lowMarks: [number, number][] = [
    [-0.3, 0.35],
    [-0.9, 0.45],
    [-1.4, 1],
    [-1.94, 0.7],
  ];
  const topMarks: [number, number][] = [
    [-0.3, 0.5],
    [-1.1, 0.4],
    [-1.5, 1],
    [-1.94, 0.5],
  ];

  // Corners 5 and 4 are the lower edges of the two flanks, 0 and 1 the upper.
  along(5, 6, bottom, lowMarks);
  along(4, 3, bottom, lowMarks);
  along(0, 7, top, topMarks);
  along(1, 2, top, topMarks);

  // The lit lip of the chevron: a thin line on the face, around the recess,
  // brighter on the edges that look up.
  const center = new T.Vector2(CHEVRON_X, 0);

  for (const side of [1, -1]) {
    const z = side * SIDE.z;
    const ring = CHEVRON.map(([x, y], i) => {
      const before = CHEVRON[(i + 5) % 6]!;
      const after = CHEVRON[(i + 1) % 6]!;
      const edgeNormal = (a: number[], b: number[]) =>
        new T.Vector2(b[1]! - a[1]!, a[0]! - b[0]!).normalize();
      const n1 = edgeNormal(before, [x, y]);
      const n2 = edgeNormal([x, y], after);
      const miter = n1.clone().add(n2).normalize();
      const length = 1 / Math.max(0.35, miter.dot(n1));
      // The outline runs clockwise: turn the miter outwards if needed.
      const outwards = miter.dot(new T.Vector2(x, y).sub(center)) < 0 ? -1 : 1;

      return {
        inner: new T.Vector3(x, y, z),
        outer: new T.Vector3(
          x + miter.x * outwards * length * 0.017,
          y + miter.y * outwards * length * 0.017,
          z,
        ),
      };
    });

    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length]!;
      const mid = a.inner.clone().add(b.inner).multiplyScalar(0.5);
      const isLower = mid.y < 0 || mid.x > CHEVRON_X + 0.06;
      const color = isLower ? srgb(92, 58, 14) : srgb(36, 22, 4);

      quad(
        [a.inner, color],
        [b.inner, color],
        [b.outer, BLACK],
        [a.outer, BLACK],
      );
    });
  }

  const geometry = new T.BufferGeometry();

  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));

  const light = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      side: T.DoubleSide,
      toneMapped: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -4,
    }),
  );

  plug.add(light);
}
