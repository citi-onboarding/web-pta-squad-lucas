// Change s2-02-web-customer-search: who sees the seller (design D7).
import { describe, expect, it } from "vitest";

import type { CustomerReader } from "../types/customer";
import { seesSellers } from "./sees-sellers";

// A role the type does not know yet, such as one added later.
const reader = (role: string) =>
  ({ id: "3f0c8a52-6d1e-4b7a-9c43-2a5e8f1b7d90", role }) as CustomerReader;

describe("seesSellers", () => {
  it.each(["MANAGER", "FINANCE"])("lets %s see the seller", (role) => {
    expect(seesSellers(reader(role))).toBe(true);
  });

  it.each(["SELLER", "ADMIN"])("keeps the seller from %s", (role) => {
    expect(seesSellers(reader(role))).toBe(false);
  });

  it.each(["AUDITOR", "", "manager"])(
    "keeps the seller from the role %j, which is not in the list",
    (role) => {
      expect(seesSellers(reader(role))).toBe(false);
    },
  );
});
