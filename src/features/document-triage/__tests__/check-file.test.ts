import { describe, expect, it } from "vitest";

import { checkFile } from "../lib/check-file";

const NOT_PDF = "Escolha um arquivo PDF.";
const TOO_LARGE = "O arquivo excede o limite de 10 MiB.";
const LIMIT = 10_485_760;

function file(name: string, type: string, size = 8) {
  return new File([new Uint8Array(size)], name, { type });
}

describe("checkFile", () => {
  it("accepts a file declared as PDF whatever its name", () => {
    expect(checkFile(file("scan", "application/pdf"))).toBeNull();
  });

  it("accepts a .pdf name without a declared type", () => {
    expect(checkFile(file("order.pdf", ""))).toBeNull();
  });

  it("accepts an uppercase .PDF name without a declared type", () => {
    expect(checkFile(file("ORDER.PDF", ""))).toBeNull();
  });

  it("refuses a file that is not a PDF by type or name", () => {
    expect(checkFile(file("photo.png", "image/png"))).toBe(NOT_PDF);
  });

  it("accepts a PDF of exactly 10485760 bytes", () => {
    expect(checkFile(file("order.pdf", "application/pdf", LIMIT))).toBeNull();
  });

  it("refuses a PDF of 10485761 bytes", () => {
    expect(checkFile(file("order.pdf", "application/pdf", LIMIT + 1))).toBe(
      TOO_LARGE,
    );
  });

  it("reports the type first when a file is also over the limit", () => {
    expect(checkFile(file("photo.png", "image/png", LIMIT + 1))).toBe(NOT_PDF);
  });

  it("accepts an empty .pdf so that the server judges its content", () => {
    expect(checkFile(file("empty.pdf", "application/pdf", 0))).toBeNull();
  });
});
