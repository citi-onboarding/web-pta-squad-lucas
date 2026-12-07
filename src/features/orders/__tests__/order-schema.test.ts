import { describe, expect, it } from "vitest";

import { draftSchema } from "../types/order";
import { firstDraft } from "./fixtures";

describe("draft response contract", () => {
  it("accepts a draft with no assigned seller", () => {
    const result = draftSchema.safeParse({ ...firstDraft, sellerId: null });

    expect(result.error?.issues ?? []).toEqual([]);
    expect(result.data?.sellerId).toBeNull();
  });
});
