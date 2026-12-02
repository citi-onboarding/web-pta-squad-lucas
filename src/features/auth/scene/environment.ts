import * as T from "three";

// Hand-made PBR reflections: a studio with softboxes.
export function createEnvironment(renderer: T.WebGLRenderer) {
  const env = new T.Scene();
  const bx = new T.BoxGeometry(1, 1, 1);
  const materials: T.Material[] = [];
  const basic = (parameters: T.MeshBasicMaterialParameters) => {
    const material = new T.MeshBasicMaterial(parameters);

    materials.push(material);

    return material;
  };
  const room = new T.Mesh(bx, basic({ color: 0x0a1228, side: T.BackSide }));

  room.scale.set(24, 14, 24);
  env.add(room);

  const pnl = (
    c: number,
    i: number,
    p: [number, number, number],
    s: [number, number, number],
  ) => {
    const m = new T.Mesh(
      bx,
      basic({ color: new T.Color(c).multiplyScalar(i) }),
    );

    m.position.set(...p);
    m.scale.set(...s);
    env.add(m);
  };

  pnl(0xffffff, 2.4, [0, 6.8, 1], [9, 0.1, 5]);
  pnl(0xd6e4ff, 2.6, [-11.5, 1.5, 2], [0.1, 7, 3.5]);
  pnl(0xffb347, 1.8, [11.5, 0, -2], [0.1, 3, 9]);
  pnl(0xe6eeff, 1.0, [0, 0, 11.5], [12, 3, 0.1]);
  pnl(0x9fc0ff, 1.4, [4, 3, -11.5], [6, 1.2, 0.1]);

  const pm = new T.PMREMGenerator(renderer);
  const target = pm.fromScene(env, 0.035);

  pm.dispose();
  bx.dispose();
  materials.forEach((material) => material.dispose());

  return target;
}
