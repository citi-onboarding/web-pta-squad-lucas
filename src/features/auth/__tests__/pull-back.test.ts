import * as T from "three";
import { describe, expect, it } from "vitest";

import * as timeline from "../lib/connection-timeline";
import { createConnection } from "../scene/connection";

type Pose = { blend: number; insertion: number; push: number };

const parts = ["blend", "insertion", "push"] as const;

// The prototype's curve, written out here.
const easeInOut = (u: number) =>
  u < 0.5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2;

function expectPose(actual: Pose, expected: Pose, when: string) {
  for (const part of parts) {
    expect(actual[part], `${part} ${when}`).toBeCloseTo(expected[part], 6);
  }
}

const pulledBackAt = (elapsedMs: number): Pose => {
  const u = Math.min(1, elapsedMs / 1000);

  return {
    insertion: 1 - easeInOut(u),
    push: 1 - easeInOut(u),
    blend: easeInOut(Math.max(0, Math.min(1, (u - 0.4) / 0.6))),
  };
};

// The real scene part: it needs no WebGL.
function buildConnection() {
  const connection = createConnection(
    new T.Scene(),
    new T.Object3D(),
    new T.Texture(),
  );

  expect(connection).toHaveProperty("reset");

  return connection;
}

describe("pull-back after sign-out", () => {
  it("goes from connected to rest within 1,000 ms, on the prototype curves", () => {
    expect(timeline).toHaveProperty("pullBackPoseAt");

    const { pullBackPoseAt } = timeline;

    for (const ms of [0, 250, 500, 750, 1_000, 5_000]) {
      expectPose(pullBackPoseAt(ms), pulledBackAt(ms), `at ${ms} ms`);
    }
  });

  it("moves the scene plug back from the instant of the reset", () => {
    const connection = buildConnection();

    connection.reset(1);

    for (const ms of [0, 500, 1_000, 2_000]) {
      expectPose(
        connection.at(1 + ms / 1000),
        pulledBackAt(ms),
        `${ms} ms after the reset`,
      );
    }
  });

  it("connects from the current pose, without a jump", () => {
    const connection = buildConnection();

    connection.reset(1);

    const before = connection.at(1.4);

    connection.start(1.4);

    expectPose(connection.at(1.4), before, "when the connection starts");
    expectPose(
      connection.at(1.75),
      { blend: 0, insertion: 1, push: connection.at(1.75).push },
      "at the contact",
    );
  });
});

describe("a scene shown again", () => {
  const rest = { blend: 1, insertion: 0, push: 0 };
  const connected = { blend: 0, insertion: 1, push: 1 };

  function buildConnectedOnce() {
    const connection = buildConnection();

    connection.start(1);
    expectPose(
      connection.at(2),
      { ...connected, push: connection.at(2).push },
      "after connecting",
    );
    expect(connection).toHaveProperty("rewind");

    return connection;
  }

  it("forgets the last connection and rests apart", () => {
    const connection = buildConnectedOnce();

    connection.rewind(false);

    expectPose(connection.at(30), rest, "after a rewind");
    expect(connection.at(30).energy).toBe(0);
  });

  it("holds the plug in the socket until it is pulled back", () => {
    const connection = buildConnectedOnce();

    connection.rewind(true);

    expectPose(connection.at(30), connected, "held");
    connection.reset(30);
    expectPose(connection.at(31), rest, "after the pull-back");
  });
});
