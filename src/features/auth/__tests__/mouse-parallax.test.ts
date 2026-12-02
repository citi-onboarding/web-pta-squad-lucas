import * as T from "three";
import { afterEach, describe, expect, it } from "vitest";

import { createParallax, poseCamera } from "../scene/camera";

// The approved amplitude at the edges of the illustration, in degrees.
const SIDEWAYS = 6.65;
const VERTICAL = 4.13;
// Long enough for the smoothed pointer to arrive, in seconds.
const SETTLED = 10;

const box = { left: 100, top: 50, width: 800, height: 600 };

const stages: HTMLElement[] = [];

// jsdom lays nothing out, so the stage is told its place.
function buildStage() {
  const stage = document.createElement("section");

  stage.getBoundingClientRect = () => box as DOMRect;
  document.body.append(stage);
  stages.push(stage);

  return stage;
}

afterEach(() => stages.splice(0).forEach((stage) => stage.remove()));

// From -1 to 1 on each axis, as the parallax reads the pointer.
function movePointer(
  stage: HTMLElement,
  x: number,
  y: number,
  pointerType = "mouse",
) {
  stage.dispatchEvent(
    new PointerEvent("pointermove", {
      pointerType,
      clientX: box.left + ((x + 1) / 2) * box.width,
      clientY: box.top + ((y + 1) / 2) * box.height,
    }),
  );
}

// Where the real camera ends up, as angles seen from the point it looks at.
function viewAngles(pointer: { x: number; y: number }, intro = 1) {
  const camera = new T.PerspectiveCamera();
  const look = new T.Vector3(0, 0, 0);

  poseCamera(
    camera,
    { distance: 10, look },
    pointer,
    intro,
    0,
    new T.Vector3(),
  );

  const from = camera.position.clone().sub(look).normalize();

  return {
    sideways: T.MathUtils.radToDeg(Math.atan2(from.x, from.z)),
    vertical: T.MathUtils.radToDeg(Math.asin(from.y)),
  };
}

const rest = viewAngles({ x: 0, y: 0 });

// How far the view is from rest.
function turned(pointer: { x: number; y: number }, intro = 1) {
  const angles = viewAngles(pointer, intro);

  return {
    sideways: angles.sideways - rest.sideways,
    vertical: angles.vertical - rest.vertical,
  };
}

function expectTurn(
  actual: { sideways: number; vertical: number },
  sideways: number,
  vertical: number,
) {
  expect.soft(actual.sideways, "sideways").toBeCloseTo(sideways, 1);
  expect.soft(actual.vertical, "vertical").toBeCloseTo(vertical, 1);
}

describe("mouse parallax amplitude", () => {
  // The view goes to the pointer's side: left is negative, up is positive.
  it.each([
    { corner: "top left", x: -1, y: -1 },
    { corner: "top right", x: 1, y: -1 },
    { corner: "bottom left", x: -1, y: 1 },
    { corner: "bottom right", x: 1, y: 1 },
  ])(
    "turns 6.65° sideways and 4.13° up or down in the $corner corner",
    ({ x, y }) => {
      const stage = buildStage();
      const parallax = createParallax(stage);

      movePointer(stage, x, y);

      // The sign follows the view the prototype gives for the same corner.
      expectTurn(
        turned(parallax.advance(SETTLED, true)),
        -x * SIDEWAYS,
        -y * VERTICAL,
      );
      parallax.dispose();
    },
  );

  it("turns in proportion halfway to the edges", () => {
    const stage = buildStage();
    const parallax = createParallax(stage);

    movePointer(stage, 0.5, -0.5);

    expectTurn(
      turned(parallax.advance(SETTLED, true)),
      -SIDEWAYS / 2,
      VERTICAL / 2,
    );
    parallax.dispose();
  });
});

// Regression coverage: what the new amplitude must not change.
describe("mouse parallax behavior", () => {
  it.each(["touch", "pen"])("ignores a %s pointer", (pointerType) => {
    const stage = buildStage();
    const parallax = createParallax(stage);

    movePointer(stage, 1, 1, pointerType);

    expectTurn(turned(parallax.advance(SETTLED, true)), 0, 0);
    parallax.dispose();
  });

  it("returns to the rest view when the pointer leaves", () => {
    const stage = buildStage();
    const parallax = createParallax(stage);

    movePointer(stage, 1, 1);
    parallax.advance(SETTLED, true);
    stage.dispatchEvent(new PointerEvent("pointerleave"));

    expectTurn(turned(parallax.advance(SETTLED, true)), 0, 0);
    parallax.dispose();
  });

  it("follows with the same smoothing, and lets go faster", () => {
    const stage = buildStage();
    const parallax = createParallax(stage);

    movePointer(stage, 1, -1);

    const followed = 1 - Math.exp(-3.2 * 0.25);
    const following = { ...parallax.advance(0.25, true) };

    expect(following.x).toBeCloseTo(followed, 10);
    expect(following.y).toBeCloseTo(-followed, 10);

    // As during the connection: back to the center at rate 16.
    const released = parallax.advance(0.25, false);

    expect(released.x).toBeCloseTo(followed * Math.exp(-16 * 0.25), 10);
    parallax.dispose();
  });

  it("stays centered while the connection runs", () => {
    const stage = buildStage();
    const parallax = createParallax(stage);

    movePointer(stage, 1, 1);

    expectTurn(turned(parallax.advance(SETTLED, false)), 0, 0);
    parallax.dispose();
  });

  it("keeps the offsets of the introduction", () => {
    const start = turned({ x: 0, y: 0 }, 0);

    expectTurn(start, T.MathUtils.radToDeg(0.05), T.MathUtils.radToDeg(0.04));
  });
});
