import { describe, expect, it } from "vitest";

import { labelFor } from "../lib/load-labels";
import { labels } from "./fixtures";

describe("labelFor", () => {
  it("covers the 33 codes of the spec table", () => {
    expect(labels).toHaveLength(33);
    expect(new Set(labels.map(([code]) => code)).size).toBe(33);
  });

  it.each(labels)("labels %s as %s", (code, label) => {
    expect(labelFor(code)).toBe(label);
  });

  it.each(["new_reason_code", "erp_override_payment_terms"])(
    "Unknown code: returns %s as is",
    (code) => {
      expect(labelFor(code)).toBe(code);
    },
  );

  it("does not read labels from the object prototype", () => {
    expect(labelFor("constructor")).toBe("constructor");
    expect(labelFor("toString")).toBe("toString");
  });
});
