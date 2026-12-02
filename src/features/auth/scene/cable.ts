import * as T from "three";

import { createSpring } from "../lib/spring";
import { CR, RAD, SEG } from "./constants";
import { add, V } from "./geometry";
import { REST_POSE } from "./rest-pose";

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

  // The outline of light on the cable: a second pass over the same vertices,
  // warm underneath and cool on top, stronger near the plug.
  const rimColors = new Float32Array(cPos.length);
  const rimGeometry = new T.BufferGeometry();

  rimGeometry.setIndex(cGeo.index);
  rimGeometry.setAttribute("position", cGeo.attributes.position!);
  rimGeometry.setAttribute("color", new T.BufferAttribute(rimColors, 3));

  const rim = add(
    rimGeometry,
    new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -4,
    }),
    scene,
    false,
    false,
  );

  rim.frustumCulled = false;

  const warm = new T.Color().setRGB(0.46, 0.25, 0.04, T.SRGBColorSpace);
  const cool = new T.Color().setRGB(0.12, 0.19, 0.32, T.SRGBColorSpace);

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
        const near = 0.45 + 0.55 * T.MathUtils.smoothstep(i / SEG, 0.45, 1);
        // Down and to the right is warm; up and to the left is cool.
        const facing = tN.y * 0.86 - tN.x * 0.5;
        const under = T.MathUtils.smoothstep(-facing, 0.42, 1) ** 2 * near;
        const over = T.MathUtils.smoothstep(facing, 0.68, 1) ** 2 * 0.6;

        rimColors[k] = warm.r * under + cool.r * over;
        rimColors[k + 1] = warm.g * under + cool.g * over;
        rimColors[k + 2] = warm.b * under + cool.b * over;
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
    rimGeometry.attributes.color!.needsUpdate = true;
  };

  // The two free points trail behind the plug, each on its own spring.
  let dragSpring: ReturnType<typeof createPointSpring> | undefined;
  let slackSpring: ReturnType<typeof createPointSpring> | undefined;

  return (plug: T.Object3D, elapsedSeconds: number, restShare: number) => {
    const attachF = plug.localToWorld(V(-2.7, 0, 0));
    const attachE = plug.localToWorld(V(-3.05, 0, 0));
    const axisW = V(1, 0, 0).applyQuaternion(
      plug.getWorldQuaternion(new T.Quaternion()),
    );
    const dT = attachF
      .clone()
      .addScaledVector(axisW, -1.25 + REST_POSE.dragNearer * restShare);

    dT.y -= 0.06 - REST_POSE.dragY * restShare;

    const cT = P1.clone().lerp(dT, 0.55);

    cT.x += REST_POSE.slackX * restShare;
    cT.y -= 0.45 - REST_POSE.slackY * restShare;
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
