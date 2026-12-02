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
    // Matte amber with a fine grain. A little of its own light keeps the lower
    // facets amber instead of brown.
    amber: physical({
      color: 0xcc7000,
      emissive: 0x241000,
      roughness: 0.62,
      metalness: 0,
      specularIntensity: 0.5,
      clearcoat: 0.07,
      clearcoatRoughness: 0.5,
      roughnessMap: noise,
      bumpMap: noise,
      bumpScale: 0.55,
      envMapIntensity: 0.3,
      sheen: 0.04,
      sheenColor: new T.Color(0xffa630),
      sheenRoughness: 0.6,
    }),
    amberWall: standard({
      color: 0x8a4a00,
      emissive: 0x1c0a00,
      roughness: 0.55,
      side: T.DoubleSide,
    }),
    sleeve: physical({
      color: 0xd88000,
      emissive: 0x221000,
      roughness: 0.36,
      metalness: 0,
      clearcoat: 0.3,
      clearcoatRoughness: 0.3,
      envMapIntensity: 0.5,
      side: T.DoubleSide,
    }),
    collar: standard({
      color: 0x30343e,
      roughness: 0.42,
      metalness: 0.55,
      envMapIntensity: 0.85,
    }),
    black: standard({ color: 0x15171c, roughness: 0.48, metalness: 0.1 }),
    inlay: standard({ color: 0x121014, roughness: 0.55, metalness: 0.2 }),
    metal: standard({
      color: 0xe6e8ec,
      emissive: 0x0e0b09,
      roughness: 0.17,
      metalness: 1,
      envMapIntensity: 1.6,
      vertexColors: true,
    }),
    // The socket: satin navy plate, blue steel lip and a darker recess.
    plate: standard({
      color: 0x18274c,
      roughness: 0.42,
      metalness: 0.55,
      roughnessMap: brushed,
      envMapIntensity: 0.8,
    }),
    plateSide: standard({
      color: 0x24365f,
      roughness: 0.34,
      metalness: 0.68,
      envMapIntensity: 1.1,
    }),
    plateSeat: standard({
      color: 0x142142,
      roughness: 0.46,
      metalness: 0.55,
      envMapIntensity: 0.9,
    }),
    lip: standard({
      color: 0x34496f,
      roughness: 0.3,
      metalness: 0.75,
      envMapIntensity: 0.85,
      side: T.DoubleSide,
    }),
    cavity: standard({
      color: 0x1a2440,
      roughness: 0.55,
      metalness: 0.3,
      envMapIntensity: 0.55,
      vertexColors: true,
      side: T.DoubleSide,
    }),
    cavityFloor: standard({
      color: 0x222c46,
      roughness: 0.55,
      metalness: 0.3,
      envMapIntensity: 0.6,
    }),
    hole: new T.MeshBasicMaterial({ color: new T.Color(0x02050c) }),
    holeWall: standard({ color: 0x05080f, roughness: 0.8, side: T.BackSide }),
    cable: standard({
      color: 0xffffff,
      map: braid,
      bumpMap: braid,
      bumpScale: 0.7,
      roughness: 0.56,
      metalness: 0.12,
      envMapIntensity: 0.75,
    }),
  };
}

export type Materials = ReturnType<typeof createMaterials>;
