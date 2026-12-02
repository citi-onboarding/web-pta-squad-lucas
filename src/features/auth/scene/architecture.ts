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
      // A soft glow on the column around the socket, without a hard line.
      g.save();
      g.strokeStyle = "rgba(244,140,30,.1)";
      g.shadowColor = "rgba(244,140,20,.75)";
      g.shadowBlur = 44;
      g.lineWidth = 12;
      g.beginPath();
      plateHalo.forEach((p, i) => {
        const q = px(...p);

        if (i) g.lineTo(...q);
        else g.moveTo(...q);
      });
      g.closePath();
      g.stroke();
      g.restore();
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

// Back wall, at world z = -7. The camera only ever sees part of it, so the
// textures cover that region alone and their plain margins stretch beyond.
const WALL = { x0: -13, x1: 9, y0: FLOOR, y1: 7.4 };
const WALL_DENSITY = 58;

// The low amber line along the foot of the wall, in world x and y.
const FOOT_LINE: Point[] = [
  [-12, -1.78],
  [-5.4, -1.78],
  [-4.35, -1.12],
  [1.6, -1.12],
];
// The upper one comes from behind the column and dies out to the left. It stays
// clear of the brand on wide and on narrow stages.
const HIGH_LINE: Point[] = [
  [1.2, 5.6],
  [1.2, 4.1],
  [-1.5, 1.9],
  [-5.6, 1.9],
];

function createBackWall(scene: T.Scene, tex: Tex, envMap: T.Texture) {
  const W = Math.round((WALL.x1 - WALL.x0) * WALL_DENSITY);
  const H = Math.round((WALL.y1 - WALL.y0) * WALL_DENSITY);
  const px = ([x, y]: Point): Point => [
    (x - WALL.x0) * WALL_DENSITY,
    (WALL.y1 - y) * WALL_DENSITY,
  ];
  const trace = (g: CanvasRenderingContext2D, points: Point[]) => {
    g.beginPath();
    points.forEach((p, i) => {
      const q = px(p);

      if (i) g.lineTo(...q);
      else g.moveTo(...q);
    });
  };
  // A raised panel with cut corners: a dark joint around it, light on the
  // upper and left edges and shade on the lower and right ones.
  const panel = (
    g: CanvasRenderingContext2D,
    [x0, y0, x1, y1]: [number, number, number, number],
    cuts: [number, number, number, number],
    tone: number,
  ) => {
    // Cuts of the upper left, upper right, lower right and lower left.
    const [a, b, c, d] = cuts;
    const outline: Point[] = [
      [x0 + a, y1],
      [x1 - b, y1],
      [x1, y1 - b],
      [x1, y0 + c],
      [x1 - c, y0],
      [x0 + d, y0],
      [x0, y0 + d],
      [x0, y1 - a],
    ];
    const [, top] = px([x0, y1]);
    const [, bottom] = px([x0, y0]);
    const fill = g.createLinearGradient(0, top, 0, bottom);

    fill.addColorStop(0, `rgba(86,122,196,${0.05 + tone})`);
    fill.addColorStop(1, "rgba(0,0,0,.12)");
    trace(g, outline);
    g.closePath();
    g.fillStyle = fill;
    g.fill();
    g.strokeStyle = "#02050f";
    g.lineWidth = 5;
    g.stroke();

    const edge = (points: Point[], style: string) => {
      trace(
        g,
        points.map(([x, y]): Point => [x + 0.06, y - 0.06]),
      );
      g.strokeStyle = style;
      g.lineWidth = 2;
      g.stroke();
    };

    edge(
      [outline[6]!, outline[7]!, outline[0]!, outline[1]!],
      "rgba(104,146,220,.34)",
    );
    edge([outline[2]!, outline[3]!, outline[4]!], "rgba(0,0,0,.55)");
  };
  const backCol = tex(
    W,
    H,
    (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);

      gr.addColorStop(0, "#050b1e");
      gr.addColorStop(1, "#0a1430");
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
      // Joints that reach the plain margins.
      [-1.42, 5.7].forEach((y) => {
        trace(g, [
          [WALL.x0, y],
          [WALL.x1, y],
        ]);
        g.strokeStyle = "#02050f";
        g.lineWidth = 5;
        g.stroke();
      });
      // Large panels. The diagonal cuts give the depth of the mockup.
      panel(g, [-12.4, -1.32, -9.35, 5.6], [0.3, 1.1, 0.3, 0.3], 0.02);
      panel(g, [-9.2, 1.75, -6.3, 5.6], [0.25, 1.7, 0.25, 0.25], 0.035);
      panel(g, [-9.2, -1.32, -6.3, 1.6], [0.25, 0.25, 0.7, 0.25], 0);
      // Its top stays under the brand.
      panel(g, [-6.15, 0.1, -2.55, 3.95], [1.5, 0.25, 0.25, 0.9], 0.015);
      panel(g, [-6.15, -0.62, -2.55, -0.05], [0.18, 0.18, 0.18, 0.18], 0.03);
      panel(g, [-2.4, 3.15, 1.8, 5.6], [0.25, 0.25, 0.25, 1.25], 0.025);
      panel(g, [-2.4, -0.62, 1.8, 2.05], [1.0, 0.25, 0.25, 0.25], 0.01);
      panel(g, [1.95, -1.32, 5.4, 5.6], [0.3, 0.3, 0.3, 0.9], 0.02);
      panel(g, [5.55, -1.32, 8.4, 5.6], [0.9, 0.3, 0.3, 0.3], 0);
      // Insets, vents and fasteners.
      panel(g, [-8.75, 2.2, -6.75, 3.5], [0.2, 0.5, 0.2, 0.2], 0.02);
      panel(g, [-5.5, 0.55, -3.2, 2.0], [0.55, 0.18, 0.18, 0.18], 0);
      for (let i = 0; i < 5; i++) {
        const y = 1.15 - i * 0.2;

        trace(g, [
          [-8.55, y],
          [-7.35, y],
        ]);
        g.strokeStyle = "#01030b";
        g.lineWidth = 5;
        g.stroke();
        trace(g, [
          [-8.55, y - 0.065],
          [-7.35, y - 0.065],
        ]);
        g.strokeStyle = "rgba(90,128,200,.22)";
        g.lineWidth = 1.5;
        g.stroke();
      }
      (
        [
          [-5.85, 0.4],
          [-2.85, 0.4],
          [-2.85, 3.7],
          [-9.0, -1.05],
          [-6.5, -1.05],
          [-2.1, -0.35],
          [-2.1, 3.45],
        ] as Point[]
      ).forEach((point) => {
        const [x, y] = px(point);

        g.fillStyle = "#02050f";
        g.beginPath();
        g.arc(x, y, 4, 0, 7);
        g.fill();
        g.fillStyle = "rgba(110,150,220,.4)";
        g.beginPath();
        g.arc(x - 1, y - 1, 1.5, 0, 7);
        g.fill();
      });
      // The grooves that carry the amber lines.
      [FOOT_LINE, HIGH_LINE].forEach((line) => {
        trace(g, line);
        g.lineJoin = "round";
        g.strokeStyle = "#02050f";
        g.lineWidth = 10;
        g.stroke();
      });
    },
    true,
  );
  const backEm = tex(
    W,
    H,
    (g, w, h) => {
      g.fillStyle = "#000";
      g.fillRect(0, 0, w, h);

      // The blue haze keeps its place and size in the world.
      const haze = (center: Point, radius: number, a: number) => {
        const [x, y] = px(center);
        const gr = g.createRadialGradient(x, y, 0, x, y, radius * WALL_DENSITY);

        gr.addColorStop(0, `rgba(52,96,196,${a})`);
        gr.addColorStop(0.5, `rgba(32,62,140,${a * 0.45})`);
        gr.addColorStop(1, "rgba(20,40,100,0)");
        g.fillStyle = gr;
        g.fillRect(0, 0, w, h);
      };

      haze([-5.94, 6.93], 12.9, 0.55);
      haze([-1.64, 1.88], 9, 0.3);

      // A thin amber core inside a soft glow, fading from `from` to `to`.
      const line = (
        points: Point[],
        from: number,
        to: number,
        strength: number,
      ) => {
        const fade = (rgb: string, a: number) => {
          const gr = g.createLinearGradient(
            px([from, 0])[0],
            0,
            px([to, 0])[0],
            0,
          );

          gr.addColorStop(0, `rgba(${rgb},${a})`);
          gr.addColorStop(1, `rgba(${rgb},0)`);

          return gr;
        };

        g.save();
        g.lineJoin = "round";
        g.lineCap = "round";
        g.globalCompositeOperation = "lighter";
        trace(g, points);
        g.strokeStyle = fade("214,122,20", 0.2 * strength);
        g.shadowColor = `rgba(220,125,20,${0.7 * strength})`;
        g.shadowBlur = 22;
        g.lineWidth = 8;
        g.stroke();
        g.shadowBlur = 5;
        g.strokeStyle = fade("255,184,90", strength);
        g.lineWidth = 2.4;
        g.stroke();
        g.restore();
      };

      line(FOOT_LINE, -3, -10.5, 0.85);
      line(HIGH_LINE, -0.6, -5.6, 0.55);
    },
    true,
  );
  const geometry = new T.PlaneGeometry(40, 14);
  const uv = geometry.attributes.uv!;

  // The plane spans x from -20 to 20 and y from FLOOR to FLOOR + 14.
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(
      i,
      (uv.getX(i) * 40 - 20 - WALL.x0) / (WALL.x1 - WALL.x0),
      (uv.getY(i) * 14) / (WALL.y1 - WALL.y0),
    );
  }

  const m = add(
    geometry,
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

      // Blurred reflections of the amber line at the foot of the back wall.
      (
        [
          [-6.6, 0.035],
          [-4.7, 0.065],
          [-3.0, 0.055],
          [-1.4, 0.03],
        ] as const
      ).forEach(([x, strength]) => {
        const [cx, cy] = fpx(x, -5.4);

        g.save();
        g.translate(cx, cy);
        g.scale(1, 6);

        const spot = g.createRadialGradient(0, 0, 0, 0, 0, 12);

        spot.addColorStop(0, `rgba(244,142,30,${strength})`);
        spot.addColorStop(1, "rgba(244,140,30,0)");
        g.fillStyle = spot;
        g.fillRect(-24, -24, 48, 48);
        g.restore();
      });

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
