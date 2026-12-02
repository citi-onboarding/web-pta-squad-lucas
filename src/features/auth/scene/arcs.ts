import * as T from "three";

import { PIN_Y } from "./constants";
import { V } from "./geometry";

// The prototype's point light, converted to the physical attenuation and
// calibrated against the r149 baseline (design D11).
const ZAP_GAIN = 1.95;
const ZAP_DECAY = 0.7;

// Small electric discharges between the plug pins and the socket.
export function createArcs(scene: T.Scene, plug: T.Object3D, sock: T.Object3D) {
  const zap = new T.PointLight(0xa9d0ff, 0, 3.4, ZAP_DECAY);

  scene.add(zap);

  const coreM = new T.MeshBasicMaterial({
    color: new T.Color(0xeef6ff).multiplyScalar(2.2),
    toneMapped: false,
  });
  const glowM = new T.MeshBasicMaterial({
    color: 0x4f93ff,
    transparent: true,
    opacity: 0.3,
    blending: T.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const bolt = (a: T.Vector3, b: T.Vector3, disp: number, depth: number) => {
    let pts = [a.clone(), b.clone()];
    let d = disp;

    for (let k = 0; k < depth; k++) {
      const n = [pts[0]!];

      for (let i = 0; i < pts.length - 1; i++) {
        const m = pts[i]!.clone().lerp(pts[i + 1]!, 0.5);

        m.x += (Math.random() - 0.5) * d;
        m.y += (Math.random() - 0.5) * d;
        m.z += (Math.random() - 0.5) * d;
        n.push(m, pts[i + 1]!);
      }
      pts = n;
      d *= 0.52;
    }

    return pts;
  };
  const arcs = Array.from({ length: 8 }, () => {
    const core = new T.Mesh(new T.BufferGeometry(), coreM);
    const glow = new T.Mesh(new T.BufferGeometry(), glowM);

    core.visible = glow.visible = false;
    core.frustumCulled = glow.frustumCulled = false;
    scene.add(core, glow);

    return {
      core,
      glow,
      life: 0,
      a: V(),
      b: V(),
      disp: 0.1,
      rt: 0,
    };
  });

  type Arc = (typeof arcs)[number];

  // A new jagged path. The previous geometries are released.
  const buildArc = (A: Arc) => {
    const pts = bolt(A.a, A.b, A.disp, 5);
    const c = new T.CatmullRomCurve3(pts, false, "chordal");

    A.core.geometry.dispose();
    A.glow.geometry.dispose();
    A.core.geometry = new T.TubeGeometry(c, pts.length * 2, 0.0048, 4, false);
    A.glow.geometry = new T.TubeGeometry(c, pts.length, 0.024, 5, false);
    A.rt = 0.028 + Math.random() * 0.02;
  };
  let zapI = 0;
  const fire = (
    a: T.Vector3,
    b: T.Vector3,
    dur: number,
    disp: number,
    power = 1,
  ) => {
    const A = arcs.find((x) => x.life <= 0) ?? arcs[0]!;

    A.a.copy(a);
    A.b.copy(b);
    A.life = dur;
    A.disp = disp;
    buildArc(A);
    A.core.visible = A.glow.visible = true;
    zap.position.copy(a).lerp(b, 0.5);
    zapI = Math.max(zapI, (1.8 + Math.random() * 1.6) * power);
  };
  const L = (x: number, y: number, z: number) => plug.localToWorld(V(x, y, z));
  const S = (x: number, y: number, z: number) => sock.localToWorld(V(x, y, z));
  const spawnIdle = () => {
    const r = Math.random();

    if (r < 0.42) {
      // A bridge between the pins, near the tips.
      const x1 = 0.5 + Math.random() * 0.26;
      const x2 = 0.5 + Math.random() * 0.26;

      fire(
        L(x1, PIN_Y - 0.07, (Math.random() - 0.5) * 0.05),
        L(x2, -PIN_Y + 0.07, (Math.random() - 0.5) * 0.05),
        0.06 + Math.random() * 0.06,
        0.11,
      );
    } else if (r < 0.8) {
      // A spark from a pin tip towards its hole.
      const y = Math.random() < 0.5 ? PIN_Y : -PIN_Y;
      const a = L(0.79, y, 0);
      const hole = S(0.3, y, 0);
      const b = a.clone().lerp(hole, 0.28 + Math.random() * 0.22);

      b.y += (Math.random() - 0.5) * 0.14;
      b.z += (Math.random() - 0.5) * 0.14;
      fire(a, b, 0.05 + Math.random() * 0.06, 0.09);
    } else {
      // A short leak on the edge of the socket recess.
      const t0 = Math.random() * 6.28;
      const t1 = t0 + 0.35 + Math.random() * 0.45;
      const r0 = 0.75;

      fire(
        S(-0.04, Math.sin(t0) * r0, -Math.cos(t0) * r0),
        S(-0.04, Math.sin(t1) * r0, -Math.cos(t1) * r0),
        0.05 + Math.random() * 0.05,
        0.06,
        0.7,
      );
    }
  };

  // The small blue-white discharge exactly at the connection.
  const contact = () => {
    for (let i = 0; i < 5; i++) {
      const t = Math.random() * 6.28;
      const r0 = 0.8 + Math.random() * 0.1;
      const r1 = r0 + 0.14 + Math.random() * 0.2;

      fire(
        S(-0.05, Math.sin(t) * r0, -Math.cos(t) * r0),
        S(
          -0.06 - Math.random() * 0.1,
          Math.sin(t + 0.2) * r1,
          -Math.cos(t + 0.2) * r1,
        ),
        0.08 + Math.random() * 0.07,
        0.09,
        2.4,
      );
    }
    zap.position.copy(S(-0.25, 0, 0.1));
    zapI = 11;
  };

  // Ages the running arcs by the elapsed time and only then starts new ones, so
  // that a new arc is drawn at least once even after a long frame.
  return (elapsedSeconds: number, starting: number, isContact = false) => {
    for (const A of arcs) {
      if (A.life <= 0) continue;
      A.life -= elapsedSeconds;
      A.rt -= elapsedSeconds;
      if (A.life <= 0) {
        A.core.visible = A.glow.visible = false;
        continue;
      }
      if (A.rt <= 0) buildArc(A);
    }
    for (let i = 0; i < starting; i++) spawnIdle();
    if (isContact) contact();
    if (arcs.some((A) => A.life > 0)) {
      glowM.opacity = 0.22 + Math.random() * 0.16;
    }
    zap.intensity = zapI * (0.7 + Math.random() * 0.6) * ZAP_GAIN;
    zapI *= Math.exp(-elapsedSeconds * 22);
  };
}
