import * as T from "three";

export type Point = [number, number];

export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

const trace = <P extends T.Path>(target: P, pts: Point[]) => {
  pts.forEach(([x, y], i) => (i ? target.lineTo(x, y) : target.moveTo(x, y)));
  target.closePath();

  return target;
};

export const shape = (pts: Point[]) => trace(new T.Shape(), pts);
export const path = (pts: Point[]) => trace(new T.Path(), pts);

export const hexPts = (r: number) =>
  Array.from({ length: 6 }, (_, k): Point => {
    const a = Math.PI / 2 + (k * Math.PI) / 3;

    return [Math.cos(a) * r, Math.sin(a) * r];
  });

export const octPts = (hw: number, hh: number, c: number): Point[] => [
  [-hw + c, hh],
  [hw - c, hh],
  [hw, hh - c],
  [hw, -hh + c],
  [hw - c, -hh],
  [-hw + c, -hh],
  [-hw, -hh + c],
  [-hw, hh - c],
];

export const circ = (cx: number, cy: number, r: number, n = 24) =>
  Array.from({ length: n }, (_, k): Point => [
    cx + Math.cos((k / n) * 6.2832) * r,
    cy + Math.sin((k / n) * 6.2832) * r,
  ]);

// Extrusions start on the XY plane and grow along +Z; they are turned to +X,
// the connection axis. A profile point (sx, sy) becomes (z = -sx, y = sy).
// Plug and socket share this mapping, which guarantees their alignment.
export const alongX = <G extends T.BufferGeometry>(g: G) =>
  g.rotateY(Math.PI / 2);

export const loft = (
  P: Point[],
  s0: number,
  s1: number,
  x0: number,
  x1: number,
) => {
  const pos: number[] = [];
  const n = P.length;
  const q = (p: Point, s: number, x: number) => [x, p[1] * s, -p[0] * s];

  for (let i = 0; i < n; i++) {
    const a = P[i]!;
    const b = P[(i + 1) % n]!;
    const A0 = q(a, s0, x0);
    const B0 = q(b, s0, x0);
    const A1 = q(a, s1, x1);
    const B1 = q(b, s1, x1);

    pos.push(...A0, ...B1, ...B0, ...A0, ...A1, ...B1);
  }

  const g = new T.BufferGeometry();

  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();

  // Makes sure the normals point outwards.
  const p = g.attributes.position!;
  const nrm = g.attributes.normal!;
  const mid = V(p.getX(0), p.getY(0), p.getZ(0));
  const nv = V(nrm.getX(0), nrm.getY(0), nrm.getZ(0));

  if (nv.dot(V(0, mid.y, mid.z)) < 0) {
    for (let i = 0; i < nrm.count; i++) {
      nrm.setXYZ(i, -nrm.getX(i), -nrm.getY(i), -nrm.getZ(i));
    }
    g.index = null;
    for (let i = 0; i < p.count; i += 3) {
      const ax = p.getX(i + 1);
      const ay = p.getY(i + 1);
      const az = p.getZ(i + 1);

      p.setXYZ(i + 1, p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2));
      p.setXYZ(i + 2, ax, ay, az);
    }
  }

  return g;
};

export const add = (
  geo: T.BufferGeometry,
  mat: T.Material | T.Material[],
  parent: T.Object3D,
  cast = true,
  recv = true,
) => {
  const m = new T.Mesh(geo, mat);

  m.castShadow = cast;
  m.receiveShadow = recv;
  parent.add(m);

  return m;
};
