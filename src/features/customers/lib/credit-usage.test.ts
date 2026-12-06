// Change s2-02-web-customer-search, requirement "Credit usage bar".
import { describe, expect, it } from "vitest";

import { creditUsage } from "./credit-usage";

const usage = (limitCents: number, openCents: number, overdueCents: number) =>
  creditUsage({ limitCents, openCents, overdueCents });

const none = { openPercent: 0, overduePercent: 0, committedPercent: 0 };

describe("credit usage", () => {
  it.each([0, -100_000])("is zero for a limit of %i cents", (limitCents) => {
    expect(usage(limitCents, 50_000, 20_000)).toEqual(none);
  });

  it("is zero when nothing is open or overdue", () => {
    expect(usage(1_000_000, 0, 0)).toEqual(none);
  });

  it("gives each part its exact share within the limit", () => {
    const result = usage(1_000_000, 300_000, 200_000);

    expect(result.openPercent).toBeCloseTo(30, 10);
    expect(result.overduePercent).toBeCloseTo(20, 10);
    expect(result.committedPercent).toBe(50);
  });

  it("fills the whole bar in proportion when open and overdue exceed the limit", () => {
    const result = usage(100_000, 80_000, 60_000);

    expect(result.openPercent).toBeCloseTo(400 / 7, 10);
    expect(result.overduePercent).toBeCloseTo(300 / 7, 10);
    expect(result.openPercent + result.overduePercent).toBeCloseTo(100, 10);
    expect(result.committedPercent).toBe(100);
  });

  it("fills the whole bar with an open amount alone above the limit", () => {
    expect(usage(100_000, 130_000, 0)).toEqual({
      openPercent: 100,
      overduePercent: 0,
      committedPercent: 100,
    });
  });

  it("has only the open part, with an exact width and a whole percent", () => {
    const result = usage(300_000, 100_000, 0);

    expect(result.openPercent).toBeCloseTo(100 / 3, 10);
    expect(result.overduePercent).toBe(0);
    expect(result.committedPercent).toBe(33);
  });

  it("has only the overdue part, with an exact width and a whole percent", () => {
    const result = usage(300_000, 0, 200_000);

    expect(result.openPercent).toBe(0);
    expect(result.overduePercent).toBeCloseTo(200 / 3, 10);
    expect(result.committedPercent).toBe(66);
  });

  it("rounds down just under the limit, so 100 means the limit is reached", () => {
    expect(usage(100_000, 59_600, 40_000).committedPercent).toBe(99);
  });

  it("counts negative amounts as zero", () => {
    const result = usage(100_000, -20_000, 30_000);

    expect(result.openPercent).toBe(0);
    expect(result.overduePercent).toBeCloseTo(30, 10);
    expect(result.committedPercent).toBe(30);
  });
});
