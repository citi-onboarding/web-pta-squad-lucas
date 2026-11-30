import * as T from "three";

import { createSpring } from "../lib/spring";
import { CR, RAD, SEG } from "./constants";
import { add, V } from "./geometry";

function createPointSpring(
  stiffness: number,
  damping: number,
  start: T.Vector3,
) {
  const x = createSpring(stiffness, damping, start.x);
  const y = createSpring(stiffness, damping, start.y);
  const z = createSpring(stiffness, damping, start.z);
  const point = start.clone();

  return (target: T.Vector3, elapsedSeconds: number) =>
    point.set(
      x.advance(target.x, elapsedSeconds),
      y.advance(target.y, elapsedSeconds),
      z.advance(target.z, elapsedSeconds),
    );
}

// A tube whose mesh is updated in place, without creating new geometry.
export function createCable(scene: T.Scene, material: T.Material) {
  const cGeo = new T.BufferGeometry();
  const cPos = new Float32Array((SEG + 1) * (RAD + 1) * 3);
  const cNor = new Float32Array(cPos.length);
  const cUV = new Float32Array((SEG + 1) * (RAD + 1) * 2);
  const cIdx: number[] = [];

  for (let i = 0; i <= SEG; i++) {
    for (let j = 0; j <= RAD; j++) {
      const k = i * (RAD + 1) + j;

      cUV[k * 2] = i / SEG;
      cUV[k * 2 + 1] = j / RAD;
    }
  }
  for (let i = 0; i < SEG; i++) {
    for (let j = 0; j < RAD; j++) {
      const a = i * (RAD + 1) + j;
      const b = (i + 1) * (RAD + 1) + j;

      cIdx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  cGeo.setIndex(cIdx);
  cGeo.setAttribute("position", new T.BufferAttribute(cPos, 3));
  cGeo.setAttribute("normal", new T.BufferAttribute(cNor, 3));
  cGeo.setAttribute("uv", new T.BufferAttribute(cUV, 2));

  const cable = add(cGeo, material, scene, true, true);

  cable.frustumCulled = false;

  const curve = new T.CatmullRomCurve3(
    [V(), V(), V(), V(), V(), V()],
    false,
    "centripetal",
  );
  const P0 = V(-11.5, -2.05, 3.4);
  const P1 = V(-8.2, -1.35, 2.7);
  const tP = V();
  const tN = V();
  const updateCable = (
    slack: T.Vector3,
    drag: T.Vector3,
    attachE: T.Vector3,
    attachF: T.Vector3,
  ) => {
    [P0, P1, slack, drag, attachE, attachF].forEach((point, i) =>
      curve.points[i]!.copy(point),
    );
    curve.updateArcLengths();

    const fr = curve.computeFrenetFrames(SEG, false);

    for (let i = 0; i <= SEG; i++) {
      curve.getPointAt(i / SEG, tP);

      const N = fr.normals[i]!;
      const B = fr.binormals[i]!;

      for (let j = 0; j <= RAD; j++) {
        const v = (j / RAD) * Math.PI * 2;
        const s = Math.sin(v);
        const c = -Math.cos(v);
        const k = (i * (RAD + 1) + j) * 3;

        tN.set(
          c * N.x + s * B.x,
          c * N.y + s * B.y,
          c * N.z + s * B.z,
        ).normalize();
        cNor[k] = tN.x;
        cNor[k + 1] = tN.y;
        cNor[k + 2] = tN.z;
        cPos[k] = tP.x + CR * tN.x;
        cPos[k + 1] = tP.y + CR * tN.y;
        cPos[k + 2] = tP.z + CR * tN.z;
      }
    }
    cGeo.attributes.position!.needsUpdate = true;
    cGeo.attributes.normal!.needsUpdate = true;
  };

  // The two free points trail behind the plug, each on its own spring.
  let dragSpring: ReturnType<typeof createPointSpring> | undefined;
  let slackSpring: ReturnType<typeof createPointSpring> | undefined;

  return (plug: T.Object3D, elapsedSeconds: number) => {
    const attachF = plug.localToWorld(V(-2.7, 0, 0));
    const attachE = plug.localToWorld(V(-3.05, 0, 0));
    const axisW = V(1, 0, 0).applyQuaternion(
      plug.getWorldQuaternion(new T.Quaternion()),
    );
    const dT = attachF.clone().addScaledVector(axisW, -1.25);

    dT.y -= 0.06;

    const cT = P1.clone().lerp(dT, 0.55);

    cT.y -= 0.45;
    // The first call places them at rest.
    dragSpring ??= createPointSpring(140, 16, dT);
    slackSpring ??= createPointSpring(38, 7.5, cT);
    updateCable(
      slackSpring(cT, elapsedSeconds),
      dragSpring(dT, elapsedSeconds),
      attachE,
      attachF,
    );
  };
}
