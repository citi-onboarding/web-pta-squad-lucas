import * as T from "three";

import { PIN_Y } from "./constants";
import { add, alongX, circ, hexPts, octPts, path, shape } from "./geometry";
import type { Materials } from "./materials";

// Origin: front face of the plate.
export function createSocket(rig: T.Object3D, M: Materials) {
  const sock = new T.Group();

  rig.add(sock);

  const s = shape(octPts(0.98, 0.98, 0.3));

  s.holes.push(path(hexPts(0.68)));

  const pg = alongX(
    new T.ExtrudeGeometry(s, {
      depth: 0.3,
      bevelThickness: 0.04,
      bevelSize: 0.04,
      bevelSegments: 2,
    }),
  ).translate(0.04, 0, 0);

  add(pg, [M.plate, M.plateSide], sock);

  const bz = shape(hexPts(0.8));

  bz.holes.push(path(hexPts(0.7)));
  add(
    alongX(
      new T.ExtrudeGeometry(bz, {
        depth: 0.018,
        bevelThickness: 0.006,
        bevelSize: 0.006,
        bevelSegments: 1,
      }),
    ).translate(-0.024, 0, 0),
    M.steel,
    sock,
  );

  const fs = shape(hexPts(0.645));

  fs.holes.push(path(circ(0, PIN_Y, 0.1)), path(circ(0, -PIN_Y, 0.1)));

  const fl = new T.ShapeGeometry(fs);

  fl.rotateY(-Math.PI / 2);
  fl.translate(0.3, 0, 0);
  add(fl, M.plateSide, sock, false);
  [PIN_Y, -PIN_Y].forEach((y) => {
    add(
      new T.CylinderGeometry(0.1, 0.1, 0.08, 28, 1, true)
        .rotateZ(-Math.PI / 2)
        .translate(0.34, y, 0),
      M.holeWall,
      sock,
      false,
    );

    const d = new T.Mesh(
      new T.CircleGeometry(0.1, 28)
        .rotateY(-Math.PI / 2)
        .translate(0.372, y, 0),
      M.hole,
    );

    sock.add(d);
  });

  return sock;
}
