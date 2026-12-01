import * as T from "three";

import { approach } from "../lib/scene-motion";
import {
  CONNECTION_MS,
  connectionPoseAt,
  contactSparkAt,
  pullBackPoseAt,
} from "../lib/connection-timeline";
import { V } from "./geometry";

const APART = { blend: 1, insertion: 0, push: 0 };
const CONNECTED = { blend: 0, insertion: 1, push: 1 };

// The part of the scene that depends on the connection: where it is along the
// timeline, the energy of the amber lines and the glow of the contact. It only
// draws; the sequence itself is moved by the connection clock.
export function createConnection(
  scene: T.Scene,
  sock: T.Object3D,
  glow: T.Texture,
  { startsConnected = false } = {},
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

  // Scene times, in seconds, of the acceptance and of the pull-back.
  let startedAt: number | null = null;
  let pulledAt: number | null = null;
  // Connected since the scene was built, waiting to be pulled back.
  let isHeld = startsConnected;
  let from = APART;
  let hasContact = false;

  // Where the plug is while no connection runs.
  const idleAt = (seconds: number) => {
    if (pulledAt !== null) {
      const elapsedMs = (seconds - pulledAt) * 1000;
      const pose = pullBackPoseAt(elapsedMs);

      return {
        pose,
        // Discharges come back once the plug is apart again.
        isApart: pose.insertion === 0,
        energy: approach(1, 0, 3, elapsedMs / 1000),
      };
    }

    return isHeld
      ? { pose: CONNECTED, isApart: false, energy: 1 }
      : { pose: APART, isApart: true, energy: 0 };
  };

  return {
    // Forgets the last connection and pull-back.
    rewind(isConnected: boolean) {
      startedAt = null;
      pulledAt = null;
      isHeld = isConnected;
      from = APART;
      hasContact = false;
      spark.visible = false;
    },
    // Continues from wherever the plug is at that instant.
    start(atSeconds: number) {
      from = idleAt(atSeconds).pose;
      startedAt = atSeconds;
    },
    // Pulls the plug out after sign-out. A connection already running stays.
    reset(atSeconds: number) {
      if (startedAt !== null) return;

      pulledAt = atSeconds;
      isHeld = false;
    },
    // The final pose, for a scene that does not move.
    still() {
      pulledAt = null;
      isHeld = false;
      spark.visible = false;

      return startedAt === null ? APART : CONNECTED;
    },
    // The connection at a scene time, in seconds.
    at(seconds: number) {
      if (startedAt === null) {
        const { pose, isApart, energy } = idleAt(seconds);

        return {
          ...pose,
          isApart,
          isFollowing: !isHeld,
          isContact: false,
          energy,
        };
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

      const { blend, insertion, push } = connectionPoseAt(elapsedMs);

      return {
        blend: from.blend * blend,
        insertion: from.insertion + (1 - from.insertion) * insertion,
        push: from.push + (1 - from.push) * push,
        isApart: false,
        isFollowing: false,
        isContact,
        energy: hasContact ? approach(0, 1, 14, sinceContact / 1000) : 0,
      };
    },
    dispose: () => spark.material.dispose(),
  };
}
