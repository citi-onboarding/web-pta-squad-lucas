import * as T from "three";

import { PIN_R, PIN_Y } from "./constants";
import { add, alongX, hexPts, shape } from "./geometry";
import type { Materials } from "./materials";
import { createPlugLight } from "./plug-light";
import { CHEVRON, facets, SIDE, STATIONS } from "./plug-shape";

// Chrome that mirrors the warm floor below and a dark band at its middle. The
// tint is baked from the normals: the pins keep their radius and length.
function tintMetal<G extends T.BufferGeometry>(geometry: G) {
  const normal = geometry.attributes.normal!;
  const colors: number[] = [];
  const middle = new T.Color(0.6, 0.56, 0.56);
  const above = new T.Color(1, 0.99, 0.98);
  const below = new T.Color(1.02, 0.78, 0.52);

  for (let i = 0; i < normal.count; i++) {
    const y = normal.getY(i);
    const color = middle
      .clone()
      .lerp(
        y > 0 ? above : below,
        T.MathUtils.smoothstep(Math.abs(y), 0.12, 0.75),
      );

    colors.push(color.r, color.g, color.b);
  }
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));

  return geometry;
}

// Origin: front face of the nose. The +X axis points at the socket.
export function createPlug(rig: T.Object3D, M: Materials) {
  const plug = new T.Group();

  rig.add(plug);
  add(
    alongX(
      new T.ExtrudeGeometry(shape(hexPts(0.56)), {
        depth: 0.3,
        bevelThickness: 0.015,
        bevelSize: 0.015,
        bevelSegments: 1,
      }),
    ).translate(-0.315, 0, 0),
    M.collar,
    plug,
  );

  // The faceted body. Its front face, at x = -0.3, is the one that touches the
  // rim of the socket.
  const body = facets(STATIONS.body, { frontCap: true, openFlanks: true });

  add(body, M.amber, plug);

  // The two flat sides, with the brand chevron sunk into them.
  const sides: T.BufferGeometry[] = [];
  const floors: T.BufferGeometry[] = [];

  for (const flip of [1, -1]) {
    const face = shape(SIDE.outline);

    face.holes.push(new T.Path(CHEVRON.map(([x, y]) => new T.Vector2(x, y))));

    const front = new T.ShapeGeometry(face);
    const floor = new T.ShapeGeometry(shape(CHEVRON));

    front.translate(0, 0, SIDE.z);
    floor.translate(0, 0, SIDE.z - SIDE.recess);

    const walls: number[] = [];

    CHEVRON.forEach(([ax, ay], i) => {
      const [bx, by] = CHEVRON[(i + 1) % CHEVRON.length]!;
      const top = SIDE.z;
      const low = SIDE.z - SIDE.recess;

      walls.push(ax, ay, top, bx, by, top, bx, by, low);
      walls.push(ax, ay, top, bx, by, low, ax, ay, low);
    });

    const wall = new T.BufferGeometry();

    wall.setAttribute("position", new T.Float32BufferAttribute(walls, 3));
    wall.setAttribute(
      "uv",
      new T.Float32BufferAttribute(
        new Array((walls.length / 3) * 2).fill(0),
        2,
      ),
    );
    wall.computeVertexNormals();

    const flat = front.toNonIndexed();

    front.dispose();
    scaleUv(flat);
    if (flip < 0) {
      // A half turn keeps the winding facing outwards on the other side.
      [flat, wall, floor].forEach((g) => g.scale(1, 1, -1));
      [flat, floor].forEach(reverse);
      reverse(wall);
    }
    sides.push(flat, wall);
    floors.push(floor);
  }
  sides.forEach((g, i) => {
    add(g, i % 2 ? M.amberWall : M.amber, plug);
  });
  floors.forEach((g) => add(g, M.inlay, plug, false));

  // Graphite collar behind the body, faceted like it.
  add(
    facets(STATIONS.collar, { frontCap: true, backCap: true }),
    M.collar,
    plug,
  );

  // The smooth amber sleeve that holds the cable, with rounded lips.
  add(
    new T.LatheGeometry(
      (
        [
          [0.2, -2.76],
          [0.262, -2.76],
          [0.29, -2.748],
          [0.302, -2.722],
          [0.31, -2.62],
          [0.322, -2.3],
          [0.338, -2.28],
          [0.34, -2.16],
          [0.2, -2.15],
        ] as const
      ).map(([r, x]) => new T.Vector2(r, x)),
      48,
    ).rotateZ(-Math.PI / 2),
    M.sleeve,
    plug,
  );

  // NBR 14136 round pins at y = ±PIN_Y.
  [PIN_Y, -PIN_Y].forEach((y) => {
    add(
      tintMetal(
        new T.CylinderGeometry(PIN_R, PIN_R, 0.7, 32).rotateZ(-Math.PI / 2),
      ).translate(0.35, y, 0),
      M.metal,
      plug,
    );
    add(
      tintMetal(
        new T.SphereGeometry(
          PIN_R,
          32,
          12,
          0,
          Math.PI * 2,
          0,
          Math.PI / 2,
        ).rotateZ(-Math.PI / 2),
      ).translate(0.7, y, 0),
      M.metal,
      plug,
    );
    add(
      tintMetal(
        new T.CylinderGeometry(0.1, 0.1, 0.03, 32).rotateZ(-Math.PI / 2),
      ).translate(0.012, y, 0),
      M.metal,
      plug,
    );
  });

  createPlugLight(plug);

  return plug;
}

// Planar coordinates for the matte grain, in the same scale as the facets.
function scaleUv(geometry: T.BufferGeometry) {
  const uv = geometry.attributes.uv!;

  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) * 0.22, uv.getY(i) * 0.22);
  }
}

// Reverses the winding of a mirrored geometry and recomputes flat normals.
function reverse(geometry: T.BufferGeometry) {
  if (geometry.index) {
    const index = geometry.index;

    for (let i = 0; i < index.count; i += 3) {
      const b = index.getX(i + 1);

      index.setX(i + 1, index.getX(i + 2));
      index.setX(i + 2, b);
    }
  } else {
    for (const attribute of Object.values(geometry.attributes)) {
      const array = attribute.array as Float32Array;
      const size = attribute.itemSize;

      for (let i = 0; i < attribute.count; i += 3) {
        const b = array.slice((i + 1) * size, (i + 2) * size);

        array.copyWithin((i + 1) * size, (i + 2) * size, (i + 3) * size);
        array.set(b, (i + 2) * size);
      }
    }
  }
  geometry.computeVertexNormals();
}
