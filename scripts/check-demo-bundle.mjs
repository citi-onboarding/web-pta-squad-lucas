// Proves that the demonstration mode is not in a normal build (design E4).
// Usage: node scripts/check-demo-bundle.mjs <build-dir> [--expect-demo]
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

/** Text that only the demo source holds. */
export const demoMarkers = [
  "Modo demonstração",
  "Aviso de demonstração",
  "pessoas fictícias, sem dados reais",
  "distrilux-demo-person",
  "patricia@distrilux.com.br",
  "Patrícia Lins",
  "Fernanda Cavalcanti",
  "Sérgio Barros",
  "Lucas Moura",
];

const textFile = /\.(?:html|js|mjs|css|json|map|txt|svg)$/;

/**
 * The problems found in a build: without `expectDemo`, any demo marker; with
 * it, any missing one, which is the control that the markers can be found.
 *
 * @param {string} directory
 * @param {{ expectDemo?: boolean }} [options]
 * @returns {string[]}
 */
export function checkDemoBundle(directory, { expectDemo = false } = {}) {
  const files = fs.existsSync(directory)
    ? fs
        .readdirSync(directory, { recursive: true, encoding: "utf8" })
        .filter((file) => textFile.test(file))
        .sort()
    : [];

  // Nothing to read must never pass as clean.
  if (!files.some((file) => file.endsWith(".js"))) {
    return [`no built script in ${directory}`];
  }

  const contents = files.map((file) => [
    file.split(path.sep).join("/"),
    fs.readFileSync(path.join(directory, file), "utf8"),
  ]);

  if (expectDemo) {
    return demoMarkers
      .filter((marker) => !contents.some(([, text]) => text.includes(marker)))
      .map((marker) => `the demo build lacks "${marker}"`);
  }

  return contents.flatMap(([file, text]) =>
    demoMarkers
      .filter((marker) => text.includes(marker))
      .map((marker) => `${file} contains "${marker}"`),
  );
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const args = process.argv.slice(2);
  const expectDemo = args.includes("--expect-demo");
  const directory = args.find((arg) => !arg.startsWith("--")) ?? "dist";
  const problems = checkDemoBundle(directory, { expectDemo });

  if (problems.length) {
    console.error(problems.join("\n"));
    process.exitCode = 1;
  } else {
    console.log(
      expectDemo
        ? `${directory}: all ${demoMarkers.length} demo markers present`
        : `${directory}: no demo content`,
    );
  }
}
