import { describe, expect, it } from "vitest";

import { creditMeter } from "../lib/credit-meter";

// Amounts in cents. The projection only draws shares; the server decides.
describe("creditMeter", () => {
  it("projects an order within the limit", () => {
    const meter = creditMeter({
      limitCents: 1_000_000,
      openCents: 300_000,
      overdueCents: 100_000,
      availableCents: 600_000,
      totalCents: 200_000,
    });

    expect(meter.base).toBe("limit");
    expect(meter.committedPercent).toBe(60);
    expect(meter.projectedCents).toBe(400_000);
    expect(meter.over).toBe(false);
    expect(meter.openPercent).toBeCloseTo(30);
    expect(meter.overduePercent).toBeCloseTo(10);
    expect(meter.orderPercent).toBeCloseTo(20);
    expect(meter.remainingPercent).toBeCloseTo(40);
  });

  it("rounds the percentage to a whole number", () => {
    const meter = creditMeter({
      limitCents: 300_000,
      openCents: 100_000,
      overdueCents: 0,
      availableCents: 200_000,
      totalCents: 1,
    });

    expect(meter.committedPercent).toBe(33);
  });

  it("passes 100% over the available credit without growing past the track", () => {
    const meter = creditMeter({
      limitCents: 1_000_000,
      openCents: 300_000,
      overdueCents: 100_000,
      availableCents: 100_000,
      totalCents: 700_000,
    });

    expect(meter.committedPercent).toBe(110);
    expect(meter.projectedCents).toBe(-600_000);
    expect(meter.over).toBe(true);
    const drawn = meter.openPercent + meter.overduePercent + meter.orderPercent;
    expect(drawn).toBeLessThanOrEqual(100.000001);
    expect(meter.remainingPercent).toBeCloseTo(0);
  });

  it("uses the available credit as the base when the limit cannot be read", () => {
    const meter = creditMeter({
      limitCents: null,
      openCents: 0,
      overdueCents: 0,
      availableCents: 500_000,
      totalCents: 200_000,
    });

    expect(meter.base).toBe("available");
    expect(meter.committedPercent).toBe(40);
    expect(meter.openPercent).toBe(0);
    expect(meter.overduePercent).toBe(0);
    expect(meter.orderPercent).toBeCloseTo(40);
    expect(meter.projectedCents).toBe(300_000);
  });

  it("has nothing to measure without a limit or available credit", () => {
    const meter = creditMeter({
      limitCents: null,
      openCents: 0,
      overdueCents: 0,
      availableCents: 0,
      totalCents: 150_000,
    });

    expect(meter.base).toBe("none");
    expect(meter.committedPercent).toBeNull();
    expect(meter.over).toBe(true);
  });
});
