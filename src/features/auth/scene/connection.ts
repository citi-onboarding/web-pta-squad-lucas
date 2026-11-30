import * as T from "three";

import { approach } from "../lib/scene-motion";
import {
  CONNECTION_MS,
  connectionPoseAt,
  contactSparkAt,
} from "../lib/connection-timeline";
import { V } from "./geometry";

const APART = { blend: 1, insertion: 0, push: 0 };

// The part of the scene that depends on the connection: where it is along the
// timeline, the energy of the amber lines and the glow of the contact. It only
// draws; the sequence itself is moved by the connection clock.
export function createConnection(
  scene: T.Scene,
  sock: T.Object3D,
  glow: T.Texture,
) {
  const spark = new T.Sprite(
    new T.SpriteMaterial({
      map: glow,
      color: 0xffffff,
      transparent: true,
      blending: T.AdditiveBlending,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    }),
  );

  spark.visible = false;
  scene.add(spark);

  // Scene time of the acceptance, in seconds.
  let startedAt: number | null = null;
  let hasContact = false;

  return {
    start(atSeconds: number) {
      startedAt = atSeconds;
    },
    // The connection at a scene time, in seconds.
    at(seconds: number) {
      if (startedAt === null) {
        return { ...APART, isConnecting: false, isContact: false, energy: 0 };
      }

      const elapsedMs = (seconds - startedAt) * 1000;
      const sinceContact = elapsedMs - CONNECTION_MS.contact;
      // True on the first frame at or after the contact.
      const isContact = sinceContact >= 0 && !hasContact;

      if (isContact) {
        hasContact = true;
        spark.position.copy(sock.localToWorld(V(-0.12, 0, 0)));
      }

      if (hasContact) {
        const { visible, scale, opacity } = contactSparkAt(sinceContact);

        spark.visible = visible;
        spark.scale.set(scale, scale, 1);
        spark.material.opacity = opacity;
      }

      return {
        ...connectionPoseAt(elapsedMs),
        isConnecting: true,
        isContact,
        energy: hasContact ? approach(0, 1, 14, sinceContact / 1000) : 0,
      };
    },
    dispose: () => spark.material.dispose(),
  };
}
