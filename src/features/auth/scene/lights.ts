import * as T from "three";

import { V } from "./geometry";

// Intensities are physical values calibrated against the r149 baseline. The
// prototype's rim light never reached its scene, so it is not ported.
export function createLights(scene: T.Scene, rig: T.Object3D) {
  scene.add(new T.HemisphereLight(0x1c2d5a, 0x04060c, 1.01));

  const key = new T.SpotLight(0xfff3e4, 58, 17.5, 0.27, 0.95, 1);

  key.position.set(-6.5, 3.8, 8.5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  key.shadow.camera.near = 3;
  key.shadow.camera.far = 26;
  scene.add(key, key.target);

  const side = new T.DirectionalLight(0xffe2bf, 1.73);

  side.position.set(-9, 0.5, 3);
  scene.add(side);

  const wash = new T.SpotLight(0x3a62c8, 24, 30, 0.6, 1, 1);

  wash.position.set(-9, 9, -1);
  wash.target.position.set(-3, 3, -7);
  scene.add(wash, wash.target);

  // Amber points around the socket: position, intensity, distance.
  const ambers = (
    [
      [V(-0.3, 2.3, 1.05), 1.16, 3.6],
      [V(-0.3, -1.25, -0.6), 0.67, 2.6],
      [V(-0.45, 0, 0), 1.12, 2.6],
    ] as const
  ).map(([p, i, d]) => {
    // The prototype used decay 1.5 with the legacy attenuation. With the
    // physical one, 0.8 reproduces its falloff.
    const l = new T.PointLight(0xffa63a, i, d, 0.8);

    l.position.copy(p);
    rig.add(l);

    return { light: l, base: i };
  });

  // The amber points light up during the introduction, from 0 to 1, and gain
  // energy at the contact, also from 0 to 1.
  const setLineLevel = (level: number, energy: number) =>
    ambers.forEach(({ light, base }) => {
      light.intensity = base * (1 + energy * 1.4) * level;
    });

  return { key, setLineLevel };
}
