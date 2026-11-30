import * as T from "three";

import { FLOOR, TH } from "./constants";
import { add, octPts } from "./geometry";
import type { Point } from "./geometry";
import type { Tex } from "./textures";

// Socket column: front at rig x = .381, z in [-2.6, 1.9], y in [FLOOR, 7].
function createColumn(rig: T.Object3D, tex: Tex, envMap: T.Texture) {
  const PZ0 = -2.6;
  const PZ1 = 1.9;
  const PY1 = 7;
  const PW = PZ1 - PZ0;
  const PH = PY1 - FLOOR;

  add(
    new T.BoxGeometry(2.6, PH, PW).translate(
      0.381 + 1.3,
      FLOOR + PH / 2,
      (PZ0 + PZ1) / 2,
    ),
    new T.MeshStandardMaterial({
      color: 0x0b1531,
      roughness: 0.6,
      metalness: 0.15,
      envMap,
    }),
    rig,
    false,
    true,
  );

  const CW = 640;
  const CH = Math.round((CW * PH) / PW);
  const px = (z: number, y: number): Point => [
    ((z - PZ0) / PW) * CW,
    ((PY1 - y) / PH) * CH,
  ];
  const TRACES: Point[][] = [
    [
      [1.18, 7.2],
      [1.18, 2.45],
      [0.62, 1.89],
      [0.62, 1.13],
    ],
    [
      [1.3, 7.2],
      [1.3, 2.4],
      [0.74, 1.84],
      [0.74, 1.13],
    ],
    [
      [PZ0 - 0.1, -2.05],
      [-1.25, -2.05],
      [-0.62, -1.42],
      [0, -1.42],
      [0, -1.13],
    ],
  ];
  const plateHalo = octPts(1.05, 1.05, 0.33);
  const pillarCol = tex(
    CW,
    CH,
    (g) => {
      const gr = g.createLinearGradient(0, 0, 0, CH);

      gr.addColorStop(0, "#0a142f");
      gr.addColorStop(0.55, "#0f1c3e");
      gr.addColorStop(1, "#0a1330");
      g.fillStyle = gr;
      g.fillRect(0, 0, CW, CH);

      const rg = g.createRadialGradient(...px(0, 0), 0, ...px(0, 0), CW * 0.7);

      rg.addColorStop(0, "rgba(40,64,120,.35)");
      rg.addColorStop(1, "rgba(40,64,120,0)");
      g.fillStyle = rg;
      g.fillRect(0, 0, CW, CH);

      const seam = (a: Point, b: Point) => {
        g.strokeStyle = "#050a1a";
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(...a);
        g.lineTo(...b);
        g.stroke();
        g.strokeStyle = "rgba(70,95,150,.35)";
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(a[0] + 2, a[1] + 2);
        g.lineTo(b[0] + 2, b[1] + 2);
        g.stroke();
      };

      seam(px(PZ0, 3.7), px(PZ1, 3.7));
      seam(px(PZ0, -1.72), px(-1.0, -1.72));
      seam(px(1.0, -1.72), px(PZ1, -1.72));
      seam(px(-1.65, PY1), px(-1.65, -1.72));
      seam(px(1.62, 3.7), px(1.62, FLOOR));
      TRACES.forEach((t) => {
        g.strokeStyle = "#040817";
        g.lineWidth = 9;
        g.lineJoin = "round";
        g.beginPath();
        t.forEach((p, i) => {
          const q = px(...p);

          if (i) g.lineTo(...q);
          else g.moveTo(...q);
        });
        g.stroke();
      });
    },
    true,
  );
  const pillarEm = tex(
    CW,
    CH,
    (g) => {
      g.fillStyle = "#000";
      g.fillRect(0, 0, CW, CH);
      g.lineJoin = "round";
      g.lineCap = "round";

      const draw = (pts: Point[], closed: boolean, k: number) => {
        const go = () => {
          g.beginPath();
          pts.forEach((p, i) => {
            const q = px(...p);

            if (i) g.lineTo(...q);
            else g.moveTo(...q);
          });
          if (closed) g.closePath();
        };

        g.save();
        g.strokeStyle = `rgba(244,150,30,${0.5 * k})`;
        g.shadowColor = "rgba(244,140,20,1)";
        g.shadowBlur = 26;
        g.lineWidth = 7;
        go();
        g.stroke();
        g.restore();
        g.save();
        g.strokeStyle = `rgba(255,205,130,${k})`;
        g.shadowColor = "#ffb347";
        g.shadowBlur = 6;
        g.lineWidth = 2.4;
        go();
        g.stroke();
        g.restore();
      };

      draw(TRACES[0]!, false, 1);
      draw(TRACES[1]!, false, 0.45);
      draw(TRACES[2]!, false, 1);
      draw(plateHalo, true, 0.9);
      (
        [
          [0.62, 1.13],
          [0.74, 1.13],
          [0, -1.13],
        ] as Point[]
      ).forEach((p) => {
        g.fillStyle = "#ffd59a";
        g.shadowColor = "#ffb347";
        g.shadowBlur = 10;
        g.beginPath();
        g.arc(...px(...p), 4, 0, 7);
        g.fill();
      });
    },
    true,
  );
  const pillarMat = new T.MeshStandardMaterial({
    map: pillarCol,
    emissive: 0xffffff,
    emissiveMap: pillarEm,
    emissiveIntensity: 1.5,
    roughness: 0.52,
    metalness: 0.2,
    envMapIntensity: 0.5,
    envMap,
  });
  const g = new T.PlaneGeometry(PW, PH);

  g.rotateY(-Math.PI / 2);
  g.translate(0.381, FLOOR + PH / 2, (PZ0 + PZ1) / 2);
  add(g, pillarMat, rig, false, true);

  return pillarMat;
}

// Back wall, at world z = -7.
function createBackWall(scene: T.Scene, tex: Tex, envMap: T.Texture) {
  const backCol = tex(
    1024,
    360,
    (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);

      gr.addColorStop(0, "#050b1e");
      gr.addColorStop(1, "#0a1430");
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
      g.strokeStyle = "#040817";
      g.lineWidth = 3;
      for (let x = 0; x < w; x += 64) {
        g.beginPath();
        g.moveTo(x, 0);
        g.lineTo(x, h);
        g.stroke();
      }
      [120, 250].forEach((y) => {
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(w, y);
        g.stroke();
      });
    },
    true,
  );
  const backEm = tex(
    1024,
    360,
    (g, w, h) => {
      g.fillStyle = "#000";
      g.fillRect(0, 0, w, h);

      const haze = (x: number, y: number, r: number, a: number) => {
        const gr = g.createRadialGradient(x, y, 0, x, y, r);

        gr.addColorStop(0, `rgba(52,96,196,${a})`);
        gr.addColorStop(0.5, `rgba(32,62,140,${a * 0.45})`);
        gr.addColorStop(1, "rgba(20,40,100,0)");
        g.fillStyle = gr;
        g.fillRect(0, 0, w, h);
      };

      haze(360, 120, 330, 0.55);
      haze(470, 250, 230, 0.3);
    },
    true,
  );
  const m = add(
    new T.PlaneGeometry(40, 14),
    new T.MeshStandardMaterial({
      map: backCol,
      emissive: 0xffffff,
      emissiveMap: backEm,
      emissiveIntensity: 0.8,
      roughness: 0.7,
      metalness: 0.1,
      envMap,
    }),
    scene,
    false,
    true,
  );

  m.position.set(0, FLOOR + 7, -7);
}

// Satin floor: 4 × 4 slabs on a single canvas, without repetition, so that the
// emissive map shares its UVs.
function createFloor(scene: T.Scene, tex: Tex, envMap: T.Texture) {
  const FW = 48;
  const FD = 32;
  const FZ = 2;
  const FCW = 1536;
  const FCH = 1024;
  const fpx = (x: number, z: number): Point => [
    ((x + FW / 2) / FW) * FCW,
    ((z - (FZ - FD / 2)) / FD) * FCH,
  ];
  const floorCol = tex(
    FCW,
    FCH,
    (g, w, h) => {
      g.fillStyle = "#070e22";
      g.fillRect(0, 0, w, h);
      g.strokeStyle = "#03060f";
      g.lineWidth = 3;
      for (let x = 0; x <= w; x += w / 12) {
        g.beginPath();
        g.moveTo(x, 0);
        g.lineTo(x, h);
        g.stroke();
      }
      for (let y = 0; y <= h; y += h / 8) {
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(w, y);
        g.stroke();
      }
    },
    true,
  );
  const floorEm = tex(
    FCW,
    FCH,
    (g, w, h) => {
      g.fillStyle = "#000";
      g.fillRect(0, 0, w, h);

      // Diffuse reflection of the blue haze of the wall.
      g.save();

      const [hx, hy] = fpx(-4, -5.2);

      g.translate(hx, hy);
      g.scale(2.2, 1.5);

      const gr = g.createRadialGradient(0, 0, 0, 0, 0, 260);

      gr.addColorStop(0, "rgba(46,84,170,.42)");
      gr.addColorStop(0.55, "rgba(36,68,150,.16)");
      gr.addColorStop(1, "rgba(30,60,140,0)");
      g.fillStyle = gr;
      g.fillRect(-300, -300, 600, 600);
      g.restore();

      // Reflection of the amber trace at the foot of the column.
      const a = Math.cos(TH);
      const b = Math.sin(TH);
      const w2 = (zr: number): Point => [0.38 * a + zr * b, -0.38 * b + zr * a];
      const p0 = fpx(...w2(-2.6));
      const p1 = fpx(...w2(0));

      g.save();
      g.lineCap = "round";
      g.strokeStyle = "rgba(244,150,40,.22)";
      g.shadowColor = "rgba(244,140,30,.6)";
      g.shadowBlur = 30;
      g.lineWidth = 16;
      g.beginPath();
      g.moveTo(p0[0], p0[1] + 6);
      g.lineTo(p1[0], p1[1] + 6);
      g.stroke();
      g.restore();
    },
    true,
  );
  const m = add(
    new T.PlaneGeometry(FW, FD),
    new T.MeshStandardMaterial({
      map: floorCol,
      emissive: 0xffffff,
      emissiveMap: floorEm,
      emissiveIntensity: 0.9,
      roughness: 0.5,
      metalness: 0.25,
      envMapIntensity: 0.1,
      envMap,
    }),
    scene,
    false,
    true,
  );

  m.rotation.x = -Math.PI / 2;
  m.position.set(0, FLOOR, FZ);
}

export function createArchitecture(
  scene: T.Scene,
  rig: T.Object3D,
  tex: Tex,
  envMap: T.Texture,
) {
  const pillar = createColumn(rig, tex, envMap);

  createBackWall(scene, tex, envMap);
  createFloor(scene, tex, envMap);

  return {
    // The amber lines of the column light up during the introduction and gain
    // energy at the contact.
    setLineLevel(level: number, energy: number) {
      pillar.emissiveIntensity = (1.5 + energy * 1.6) * level;
    },
  };
}
