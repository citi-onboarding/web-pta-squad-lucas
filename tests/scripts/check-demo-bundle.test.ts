import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { describe, expect, it } from "vitest";

import {
  checkDemoBundle,
  demoMarkers,
} from "../../scripts/check-demo-bundle.mjs";

function build(files: Record<string, string>) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "demo-bundle-"));

  for (const [name, content] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(root, name)), { recursive: true });
    fs.writeFileSync(path.join(root, name), content);
  }

  return root;
}

const clean = { "index.html": "<div></div>", "assets/app.js": "const a = 1;" };

describe("demo bundle check", () => {
  it("passes a build without demo content", () => {
    expect(checkDemoBundle(build(clean))).toEqual([]);
  });

  it.each(["assets/app.js", "assets/chunk.css", "index.html"])(
    "fails and names demo content in %s",
    (file) => {
      const problems = checkDemoBundle(
        build({ ...clean, [file]: 'x="Patrícia Lins"' }),
      );

      expect(problems).toEqual([`${file} contains "Patrícia Lins"`]);
    },
  );

  it.each([
    { directory: "a missing directory", root: () => "/no/such/dist" },
    {
      directory: "a directory without scripts",
      root: () => build({ "index.html": "<div></div>" }),
    },
  ])("fails on $directory", ({ root }) => {
    expect(checkDemoBundle(root())).not.toEqual([]);
  });

  it("requires every marker in a demo build", () => {
    const all = build({ "assets/demo.js": demoMarkers.join(";") });

    expect(demoMarkers.length).toBeGreaterThan(0);
    expect(checkDemoBundle(all, { expectDemo: true })).toEqual([]);
    expect(checkDemoBundle(build(clean), { expectDemo: true })).toHaveLength(
      demoMarkers.length,
    );
  });

  // Keeps the markers honest: each one is real demo source.
  it("looks only for text that the demo source holds", () => {
    const directory = path.join(process.cwd(), "src/app/demo");
    const source = fs
      .readdirSync(directory)
      .map((name) => fs.readFileSync(path.join(directory, name), "utf8"))
      .join("\n");

    expect(demoMarkers.length).toBeGreaterThan(0);
    for (const marker of demoMarkers) expect(source).toContain(marker);
  });
});
