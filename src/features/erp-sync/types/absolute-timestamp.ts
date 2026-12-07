import { z } from "zod";

import { parseAbsolute } from "@/shared/lib/datetime";

// API timestamps are instants: they must carry Z or a numeric offset.
export const absoluteTimestampSchema = z.string().transform((value, ctx) => {
  try {
    return parseAbsolute(value);
  } catch {
    ctx.issues.push({
      code: "custom",
      message: "Expected a date-time with Z or a numeric time-zone offset.",
      input: value,
    });
    return z.NEVER;
  }
});
