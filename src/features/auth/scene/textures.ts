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
  // A basket braid: pairs of round strands that cross over and under on the
  // two diagonals. Computed per pixel so that it fills the surface without
  // gaps and repeats both ways without a seam.
  const braid = tex(
    128,
    128,
    (g, w, h) => {
      const image = g.createImageData(w, h);
      // Weave cells along each diagonal of the tile. It must be even.
      const cells = 4;
      const fract = (v: number) => v - Math.floor(v);

      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const a = ((x + 0.5) / w + (y + 0.5) / h) * (cells / 2);
          const b = ((x + 0.5) / w - (y + 0.5) / h + 1) * (cells / 2);
          const isOver = (Math.floor(a) + Math.floor(b)) % 2 === 0;
          const [along, across] = isOver ? [a, b] : [b, a];
          // Two round strands across the cell, dipping under at both ends.
          const round = Math.sin(fract(across * 2) * Math.PI) ** 0.6;
          const dip = 0.45 + 0.55 * Math.sin(fract(along) * Math.PI) ** 0.5;
          const light = round * dip * (isOver ? 1 : 0.8);
          const at = (y * w + x) * 4;

          image.data[at] = 14 + 50 * light;
          image.data[at + 1] = 15 + 51 * light;
          image.data[at + 2] = 18 + 57 * light;
          image.data[at + 3] = 255;
        }
      }
      g.putImageData(image, 0, 0);
    },
    true,
    [60, 5],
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
