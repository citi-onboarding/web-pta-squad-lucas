import * as T from "three";

import { PIN_R, PIN_Y } from "./constants";
import { add, alongX, hexPts, loft, octPts, shape } from "./geometry";
import type { Point } from "./geometry";
import type { Materials } from "./materials";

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
    M.black,
    plug,
  );

  const BODY = octPts(0.66, 0.74, 0.24);

  add(
    alongX(
      new T.ExtrudeGeometry(shape(BODY), {
        depth: 1.0,
        bevelThickness: 0.06,
        bevelSize: 0.06,
        bevelSegments: 3,
      }),
    ).translate(-1.36, 0, 0),
    M.amber,
    plug,
  );

  const RING = octPts(0.715, 0.795, 0.255);

  add(loft(RING, 1, 0.985, -1.4, -1.5), M.black, plug);
  add(loft(RING, 0.985, 0.56, -1.5, -1.98), M.amberD, plug);
  {
    const cap = new T.ShapeGeometry(
      shape(RING.map(([x, y]): Point => [x * 0.56, y * 0.56])),
    );

    cap.rotateY(-Math.PI / 2);
    cap.translate(-1.98, 0, 0);
    add(cap, M.black, plug);
  }
  add(
    new T.CylinderGeometry(0.37, 0.37, 0.16, 40)
      .rotateZ(-Math.PI / 2)
      .translate(-2.06, 0, 0),
    M.black,
    plug,
  );
  add(
    new T.CylinderGeometry(0.272, 0.232, 0.6, 40)
      .rotateZ(-Math.PI / 2)
      .translate(-2.44, 0, 0),
    M.amber,
    plug,
  );
  (
    [
      [-2.28, 0.268],
      [-2.42, 0.258],
      [-2.56, 0.248],
    ] as const
  ).forEach(([x, r]) =>
    add(
      new T.TorusGeometry(r, 0.013, 8, 40)
        .rotateY(Math.PI / 2)
        .translate(x, 0, 0),
      M.black,
      plug,
    ),
  );
  add(
    new T.CylinderGeometry(0.236, 0.236, 0.05, 40)
      .rotateZ(-Math.PI / 2)
      .translate(-2.76, 0, 0),
    M.black,
    plug,
  );

  // Brand chevron, inlaid on both sides.
  {
    const w = 0.36;
    const h = 0.62;
    const t = 0.15;
    const chev = shape([
      [-w / 2, h / 2],
      [-w / 2 + t, h / 2],
      [w / 2, 0],
      [-w / 2 + t, -h / 2],
      [-w / 2, -h / 2],
      [w / 2 - t, 0],
    ]);
    const cg = new T.ExtrudeGeometry(chev, {
      depth: 0.018,
      bevelThickness: 0.006,
      bevelSize: 0.006,
      bevelSegments: 1,
    });

    add(cg.clone().translate(-0.82, 0, 0.709), M.inlay, plug);
    add(cg.clone().rotateY(Math.PI).translate(-0.82, 0, -0.709), M.inlay, plug);
    cg.dispose();
  }

  // NBR 14136 round pins at y = ±PIN_Y.
  [PIN_Y, -PIN_Y].forEach((y) => {
    add(
      new T.CylinderGeometry(PIN_R, PIN_R, 0.7, 32)
        .rotateZ(-Math.PI / 2)
        .translate(0.35, y, 0),
      M.metal,
      plug,
    );
    add(
      new T.SphereGeometry(PIN_R, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2)
        .rotateZ(-Math.PI / 2)
        .translate(0.7, y, 0),
      M.metal,
      plug,
    );
    add(
      new T.CylinderGeometry(0.1, 0.1, 0.03, 32)
        .rotateZ(-Math.PI / 2)
        .translate(0.012, y, 0),
      M.metal,
      plug,
    );
  });

  return plug;
}
