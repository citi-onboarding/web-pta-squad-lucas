import { describe, expect, it } from "vitest";

import { createDischargeSchedule } from "../lib/discharge-schedule";
import { approach, calmFloat, floatPose, introAt } from "../lib/scene-motion";
import { createSpring } from "../lib/spring";

const restPose = { x: 0, y: 0.07, yaw: -0.035, roll: 0.025 };

const frameRates = [10, 24, 30, 60, 144];

// Frame times up to `end`, the last frame being shorter when needed.
function framesUntil(end: number, fps: number) {
  const whole = Math.floor(end * fps);
  const times = Array.from({ length: whole }, (_, i) => (i + 1) / fps);

  if (end - whole / fps > 1e-9) times.push(end);

  return times;
}

// Runs one value through the frames of a given rate.
function runAt(
  end: number,
  fps: number,
  start: number,
  next: (value: number, elapsed: number) => number,
) {
  let previous = 0;

  return framesUntil(end, fps).reduce((value, time) => {
    const elapsed = time - previous;

    previous = time;

    return next(value, elapsed);
  }, start);
}

// The two cable points of the prototype.
const cableSprings = [
  { point: "near", stiffness: 140, damping: 16 },
  { point: "far", stiffness: 38, damping: 7.5 },
];

describe("cable springs", () => {
  it("integrate in fixed steps of 1/120 s, keeping the remainder", () => {
    const spring = createSpring(140, 16, 0);
    // One semi-implicit Euler step from rest towards 1.
    const oneStep = 140 / 120 / 120;

    expect(spring.advance(1, 0.005)).toBe(0);
    expect(spring.advance(1, 0.005)).toBeCloseTo(oneStep, 12);
  });

  it.each(cableSprings)(
    "reach the same position of the $point point at any frame rate",
    ({ stiffness, damping }) => {
      // Away from a step boundary, where rounding could add or drop a step.
      const end = 0.254;
      const positions = frameRates.map((fps) => {
        const spring = createSpring(stiffness, damping, 0);

        return runAt(end, fps, 0, (_, elapsed) => spring.advance(1, elapsed));
      });

      expect(positions[0]).toBeGreaterThan(0.5);

      for (const position of positions) {
        expect(position).toBeCloseTo(positions[0]!, 10);
      }
    },
  );

  it.each(cableSprings)(
    "leave the $point point at its target after a long gap",
    ({ stiffness, damping }) => {
      const position = createSpring(stiffness, damping, 0).advance(1, 600);

      expect(Number.isFinite(position)).toBe(true);
      expect(Math.abs(position - 1)).toBeLessThan(0.05);
    },
  );
});

describe("motion by elapsed time", () => {
  it("smooths a value by the same amount at any frame rate", () => {
    const expected = 1 - Math.exp(-3.2 * 0.5);

    for (const fps of frameRates) {
      const value = runAt(0.5, fps, 0, (current, elapsed) =>
        approach(current, 1, 3.2, elapsed),
      );

      expect(value).toBeCloseTo(expected, 10);
    }
  });

  it("calms the floating while busy and restores it afterwards", () => {
    for (const fps of frameRates) {
      const calmed = runAt(1, fps, 1, (amplitude, elapsed) =>
        calmFloat(amplitude, true, elapsed),
      );
      const restored = runAt(1, fps, calmed, (amplitude, elapsed) =>
        calmFloat(amplitude, false, elapsed),
      );

      expect(calmed).toBeCloseTo(0.28 + 0.72 * Math.exp(-3), 10);
      expect(restored).toBeCloseTo(1 + (calmed - 1) * Math.exp(-3), 10);
    }

    expect(calmFloat(1, true, 600)).toBeCloseTo(0.28, 10);
  });

  it("floats the plug as the prototype does at a given time", () => {
    const t = 2.5;
    const pose = floatPose(t, 1);

    expect(pose.x).toBeCloseTo(Math.sin(t * 0.5) * 0.02, 10);
    expect(pose.y).toBeCloseTo(
      0.07 + Math.sin(t * 0.8) * 0.04 + Math.sin(t * 1.7 + 1) * 0.012,
      10,
    );
    expect(pose.yaw).toBeCloseTo(-0.035 + Math.sin(t * 0.45 + 2) * 0.014, 10);
    expect(pose.roll).toBeCloseTo(0.025 + Math.sin(t * 0.6) * 0.011, 10);

    const calm = floatPose(t, 0.28);

    for (const axis of ["x", "y", "yaw", "roll"] as const) {
      expect(calm[axis] - restPose[axis]).toBeCloseTo(
        (pose[axis] - restPose[axis]) * 0.28,
        10,
      );
    }

    expect(floatPose(t, 0)).toStrictEqual(restPose);
  });

  it("plays the introduction over the prototype's times and holds its end", () => {
    expect(introAt(0)).toStrictEqual({ camera: 0, lights: 0 });
    expect(introAt(0.1).camera).toBe(0);
    expect(introAt(0.3).lights).toBe(0);
    // Halfway: the camera eases out, the lines ease in and out.
    expect(introAt(1.05).camera).toBeCloseTo(0.875, 10);
    expect(introAt(0.75).lights).toBeCloseTo(0.5, 10);
    expect(introAt(1.2).lights).toBeCloseTo(1, 10);
    expect(introAt(1.9).camera).toBeLessThan(1);
    expect(introAt(2).camera).toBeCloseTo(1, 10);
    expect(introAt(600)).toStrictEqual({ camera: 1, lights: 1 });
  });
});

// With every random value at 0.5, a burst has 2 discharges 90 ms apart, and
// the next one starts 3.1 s later at rest, or 4.2 s later while busy.
const half = () => 0.5;

// When each discharge starts, as seen by the frames of a given rate.
function dischargesAt(fps: number, end: number, isBusy = false) {
  const schedule = createDischargeSchedule(half);

  return framesUntil(end, fps).flatMap((time) =>
    Array.from({ length: schedule.due(time, isBusy) }, () => time),
  );
}

function expectedTimes(interval: number, end: number) {
  const times: number[] = [];

  for (let burst = 1.9; burst < end; burst += interval) {
    times.push(burst, burst + 0.09);
  }

  return times;
}

describe("idle discharges", () => {
  it.each([
    { state: "at rest", isBusy: false, interval: 3.1 },
    { state: "while busy", isBusy: true, interval: 4.2 },
  ])(
    "start at the same times at any frame rate $state",
    ({ isBusy, interval }) => {
      const expected = expectedTimes(interval, 19.5);

      for (const fps of frameRates) {
        const seen = dischargesAt(fps, 19.5, isBusy);

        expect(seen).toHaveLength(expected.length);

        // Each one starts on the first frame at or after its time.
        seen.forEach((time, i) => {
          expect(time).toBeGreaterThanOrEqual(expected[i]! - 1e-9);
          expect(time - expected[i]!).toBeLessThan(1 / fps + 1e-9);
        });
      }
    },
  );

  it("become rarer while busy", () => {
    expect(dischargesAt(60, 60, true).length).toBeGreaterThan(0);
    expect(dischargesAt(60, 60, true).length).toBeLessThan(
      dischargesAt(60, 60).length,
    );
  });

  it("are not replayed together after a suspension", () => {
    const schedule = createDischargeSchedule(half);
    const count = (from: number, to: number) =>
      framesUntil(to - from, 60).reduce(
        (total, time) => total + schedule.due(from + time, false),
        0,
      );

    expect(count(0, 2.5)).toBe(2);
    // Nothing is drawn for ten minutes, then frames come back.
    expect(schedule.due(600, false) + count(600, 601)).toBeLessThanOrEqual(2);
    // And the discharges go on.
    expect(count(601, 611)).toBeGreaterThan(0);
  });
});
