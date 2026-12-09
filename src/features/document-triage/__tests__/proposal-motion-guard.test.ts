import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

// Spec: motion of the contract proposal. Every animation or transition class
// of the proposal moves only when the reader allows motion.

/** Vitest resolves its root to the repository root. */
const components = path.join(
  process.cwd(),
  "src/features/document-triage/components",
);

// The upload, the document viewer, and the screen around the result are not
// part of the proposal.
const outsideProposal = new Set([
  "pdf-viewer.tsx",
  "triage-document.tsx",
  "triage-file-picker.tsx",
  "triage-screen.tsx",
]);

const MOTION =
  /(?:^|[\s"'`{])([\w:[\]-]*?(?:animate-[\w[\]-]+|transition(?:-[\w[\]-]+)?))(?=[\s"'`}]|$)/g;

function motionClasses(source: string) {
  return [...source.matchAll(MOTION)].map(([, token]) => token!);
}

describe("motion of the contract proposal", () => {
  const files = fs
    .readdirSync(components)
    .filter((name) => /\.tsx?$/.test(name) && !outsideProposal.has(name));

  it("finds the animated parts of the proposal", () => {
    expect(
      files.flatMap((name) =>
        motionClasses(fs.readFileSync(path.join(components, name), "utf8")),
      ),
    ).not.toEqual([]);
  });

  it.each(files)("lets %s move only when motion is allowed", (name) => {
    const unsafe = motionClasses(
      fs.readFileSync(path.join(components, name), "utf8"),
    ).filter(
      (token) =>
        !token.startsWith("motion-safe:") &&
        !token.startsWith("motion-reduce:"),
    );

    expect(unsafe).toEqual([]);
  });
});
