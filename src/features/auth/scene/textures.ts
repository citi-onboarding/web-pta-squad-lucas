import * as T from "three";

type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void;

// Every procedural texture is kept so that the scene can dispose of it.
export function createTextureFactory(renderer: T.WebGLRenderer) {
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const created: T.Texture[] = [];
  const tex = (
    w: number,
    h: number,
    draw: Draw,
    srgb: boolean,
    rep?: [number, number],
  ) => {
    const c = document.createElement("canvas");

    c.width = w;
    c.height = h;
    draw(c.getContext("2d")!, w, h);

    const t = new T.CanvasTexture(c);

    // Only color textures are sRGB; data textures stay linear.
    if (srgb) t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = Math.min(8, maxAniso);
    if (rep) {
      t.wrapS = t.wrapT = T.RepeatWrapping;
      t.repeat.set(rep[0], rep[1]);
    }
    created.push(t);

    return t;
  };

  return { tex, dispose: () => created.forEach((t) => t.dispose()) };
}

export type Tex = ReturnType<typeof createTextureFactory>["tex"];

export function createSurfaceTextures(tex: Tex) {
  const noise = tex(
    256,
    256,
    (g, w, h) => {
      const d = g.createImageData(w, h);

      for (let i = 0; i < w * h; i++) {
        const v = (205 + Math.random() * 50) | 0;

        d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v;
        d.data[i * 4 + 3] = 255;
      }
      g.putImageData(d, 0, 0);
    },
    false,
    [2.5, 2.5],
  );
  const brushed = tex(
    512,
    64,
    (g, w, h) => {
      g.fillStyle = "#c8c8c8";
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 900; i++) {
        const y = Math.random() * h;
        const v = (150 + Math.random() * 100) | 0;

        g.fillStyle = `rgba(${v},${v},${v},.5)`;
        g.fillRect(Math.random() * w, y, 30 + Math.random() * 160, 0.7);
      }
    },
    false,
    [1.2, 1.2],
  );
  const braid = tex(
    64,
    64,
    (g, w, h) => {
      g.fillStyle = "#16171b";
      g.fillRect(0, 0, w, h);
      for (let cy = 0; cy < h; cy += 16) {
        for (let cx = 0; cx < w; cx += 16) {
          const dir = ((cx + cy) / 16) % 2;

          for (let k = 0; k < 4; k++) {
            g.strokeStyle = k % 2 ? "#2b2d34" : "#3a3c45";
            g.lineWidth = 2.6;
            g.beginPath();
            if (dir) {
              g.moveTo(cx + k * 4, cy);
              g.lineTo(cx + k * 4 + 4, cy + 16);
            } else {
              g.moveTo(cx, cy + k * 4);
              g.lineTo(cx + 16, cy + k * 4 + 4);
            }
            g.stroke();
          }
        }
      }
    },
    true,
    [70, 5],
  );

  return { noise, brushed, braid };
}

// The soft round glow of the contact sprite.
export function createGlowTexture(tex: Tex) {
  return tex(
    128,
    128,
    (g, w) => {
      const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);

      gr.addColorStop(0, "rgba(255,255,255,1)");
      gr.addColorStop(0.18, "rgba(225,238,255,.85)");
      gr.addColorStop(0.45, "rgba(140,190,255,.25)");
      gr.addColorStop(1, "rgba(120,170,255,0)");
      g.fillStyle = gr;
      g.fillRect(0, 0, w, w);
    },
    true,
  );
}
