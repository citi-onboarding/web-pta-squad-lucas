import * as T from "three";

import type { createSurfaceTextures } from "./textures";

// `envMap` goes on every PBR material: without it, three replaces
// `envMapIntensity` with the intensity of the scene environment.
export function createMaterials(
  { noise, brushed, braid }: ReturnType<typeof createSurfaceTextures>,
  envMap: T.Texture,
) {
  const standard = (parameters: T.MeshStandardMaterialParameters) =>
    new T.MeshStandardMaterial({ ...parameters, envMap });
  const physical = (parameters: T.MeshPhysicalMaterialParameters) =>
    new T.MeshPhysicalMaterial({ ...parameters, envMap });

  return {
    amber: physical({
      color: 0xea8e06,
      roughness: 0.5,
      metalness: 0,
      clearcoat: 0.14,
      clearcoatRoughness: 0.45,
      roughnessMap: noise,
      bumpMap: noise,
      bumpScale: 0.004,
      envMapIntensity: 0.4,
      sheen: 0.35,
      sheenColor: new T.Color(0xffc266),
      sheenRoughness: 0.6,
    }),
    amberD: physical({
      color: 0xdc8205,
      roughness: 0.5,
      clearcoat: 0.12,
      clearcoatRoughness: 0.45,
      envMapIntensity: 0.4,
      roughnessMap: noise,
      side: T.DoubleSide,
      flatShading: true,
    }),
    black: standard({ color: 0x15171c, roughness: 0.48, metalness: 0.1 }),
    inlay: standard({ color: 0x0b1633, roughness: 0.3, metalness: 0.45 }),
    metal: standard({
      color: 0xe6e8ec,
      roughness: 0.19,
      metalness: 1,
      envMapIntensity: 1.35,
    }),
    plate: standard({
      color: 0x1b2c5e,
      roughness: 0.3,
      metalness: 0.7,
      roughnessMap: brushed,
      envMapIntensity: 1.15,
    }),
    steel: standard({
      color: 0xb9c0cc,
      roughness: 0.3,
      metalness: 1,
      roughnessMap: brushed,
      envMapIntensity: 1.2,
    }),
    plateSide: standard({ color: 0x0b1430, roughness: 0.5, metalness: 0.45 }),
    hole: new T.MeshBasicMaterial({ color: new T.Color(0x0a1834) }),
    holeWall: standard({ color: 0x05080f, roughness: 0.8, side: T.BackSide }),
    cable: standard({
      color: 0xffffff,
      map: braid,
      bumpMap: braid,
      bumpScale: 0.012,
      roughness: 0.62,
      metalness: 0.05,
    }),
  };
}

export type Materials = ReturnType<typeof createMaterials>;
