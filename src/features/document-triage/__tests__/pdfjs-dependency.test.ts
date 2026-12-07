import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

it("pins the reviewed PDF.js version", () => {
  const manifest = JSON.parse(readFileSync("package.json", "utf8"));
  expect(manifest.dependencies["pdfjs-dist"]).toBe("6.5.438");
});
