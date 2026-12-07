import { describe, expect, it } from "vitest";

import { startConnectionClock } from "../lib/connection-clock";
import {
  CONNECTION_MS,
  connectionPoseAt,
  contactSparkAt,
} from "../lib/connection-timeline";
import { CONN_X, IDLE_X } from "../scene/constants";

type Pose = { blend: number; insertion: number; push: number };

type Clock = NonNullable<Parameters<typeof startConnectionClock>[1]>;

// The prototype's curves, written out here.
const easeOut = (u: number) => 1 - (1 - u) ** 3;
const easeInOut = (u: number) =>
  u < 0.5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2;

function expectPose(elapsedMs: number, expected: Pose) {
  const pose = connectionPoseAt(elapsedMs);

  for (const part of ["blend", "insertion", "push"] as const) {
    expect(pose[part], `${part} at ${elapsedMs} ms`).toBeCloseTo(
      expected[part],
      10,
    );
  }
}

describe("connection timeline", () => {
  it("keeps the contract times, with the reveal ending at 750 ms", () => {
    expect(CONNECTION_MS).toStrictEqual({
      contact: 350,
      reveal: 420,
      flash: 80,
      fade: 330,
    });
    expect(CONNECTION_MS.reveal + CONNECTION_MS.fade).toBe(750);
  });

  it("starts from the rest pose and aligns the pins from 0 to 100 ms", () => {
    expectPose(0, { blend: 1, insertion: 0, push: 0 });
    expectPose(50, { blend: 1 - easeOut(0.5), insertion: 0, push: 0 });
    // The camera starts to approach at 80 ms.
    expectPose(100, { blend: 0, insertion: 0, push: easeInOut(20 / 300) });
  });

  it("plugs in from 100 to 350 ms", () => {
    expectPose(162.5, {
      blend: 0,
      insertion: easeInOut(0.25),
      push: easeInOut(82.5 / 300),
    });
    expectPose(225, {
      blend: 0,
      insertion: 0.5,
      push: easeInOut(145 / 300),
    });
    expectPose(350, { blend: 0, insertion: 1, push: easeInOut(0.9) });
  });

  it("stays plugged in at the reveal and until it ends", () => {
    expectPose(420, { blend: 0, insertion: 1, push: 1 });
    expectPose(750, { blend: 0, insertion: 1, push: 1 });
    expectPose(60_000, { blend: 0, insertion: 1, push: 1 });
  });

  // Regression coverage: the contract places the connection uses.
  it("connects between the contract positions", () => {
    expect([IDLE_X, CONN_X]).toStrictEqual([-1.5, 0.27]);
  });

  it("grows and fades the contact spark with the time since the contact", () => {
    const expectSpark = (ms: number, scale: number, opacity: number) => {
      const spark = contactSparkAt(ms);

      expect(spark.visible, `visible at ${ms} ms`).toBe(true);
      expect(spark.scale, `scale at ${ms} ms`).toBeCloseTo(scale, 10);
      expect(spark.opacity, `opacity at ${ms} ms`).toBeCloseTo(opacity, 10);
    };

    expectSpark(0, 0.4, 1);
    expectSpark(35, 0.4 + 0.5 * 5.2, 1);
    expectSpark(70, 5.6, 1);
    expectSpark(195, 5.6 + 0.125 * 3, 0.5);
    expect(contactSparkAt(351).visible).toBe(false);
    expect(contactSparkAt(60_000).visible).toBe(false);
  });
});

// A clock moved by hand. It runs the timers that fall due, in order of time.
function manualClock(start = 5_000) {
  let time = start;
  let lastHandle = 0;
  const timers = new Map<number, { at: number; run: () => void }>();

  const clock: Clock = {
    now: () => time,
    setTimeout: (run, ms) => {
      timers.set(++lastHandle, { at: time + ms, run });

      return lastHandle;
    },
    clearTimeout: (handle) => {
      timers.delete(handle as number);
    },
  };
  const advanceTo = (end: number) => {
    for (;;) {
      const next = [...timers]
        .filter(([, timer]) => timer.at <= end)
        .sort(([, a], [, b]) => a.at - b.at)[0];

      if (!next) break;
      timers.delete(next[0]);
      time = next[1].at;
      next[1].run();
    }
    time = end;
  };

  return {
    clock,
    start,
    advance: (ms: number) => advanceTo(time + ms),
  };
}

function startRecorded() {
  const manual = manualClock();
  const events: string[] = [];
  const connection = startConnectionClock(
    {
      onContact: () =>
        events.push(`contact ${manual.clock.now() - manual.start}`),
      onReveal: () =>
        events.push(`reveal ${manual.clock.now() - manual.start}`),
    },
    manual.clock,
  );

  return { ...manual, events, connection };
}

describe("connection clock", () => {
  it("reports the instant it started from", () => {
    const { connection, start } = startRecorded();

    expect(connection.startedAt).toBe(start);
  });

  it("calls the contact at 350 ms and the reveal at 420 ms, once each", () => {
    const { advance, events } = startRecorded();

    // Nothing here draws: only timers move the sequence.
    advance(349);
    expect(events).toStrictEqual([]);
    advance(1);
    expect(events).toStrictEqual(["contact 350"]);
    advance(69);
    expect(events).toStrictEqual(["contact 350"]);
    advance(1);
    expect(events).toStrictEqual(["contact 350", "reveal 420"]);
    advance(10_000);
    expect(events).toHaveLength(2);
  });

  it("calls nothing that has not run once it is cancelled", () => {
    const { advance, events, connection } = startRecorded();

    advance(360);
    connection.cancel();
    advance(10_000);

    expect(events).toStrictEqual(["contact 350"]);
  });
});
