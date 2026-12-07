import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repositoryRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../..",
);

// Reads a file from the repository root with LF line endings, so the same
// patterns work on Windows checkouts (CRLF).
export function readRepositoryFile(relativePath: string) {
  return readFileSync(path.join(repositoryRoot, relativePath), "utf8").replace(
    /\r\n?/g,
    "\n",
  );
}
