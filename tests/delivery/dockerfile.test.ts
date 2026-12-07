import { describe, expect, it } from "vitest";

import { readRepositoryFile } from "./read-repository-file";

// Only whole lines are comments in a Dockerfile, so they are dropped before
// reading the stages.
const dockerfile = readRepositoryFile("Dockerfile").replace(
  /^[ \t]*#.*$/gm,
  "",
);

// Returns the instructions of the stage named `name`, up to the next FROM.
function stage(name: string) {
  const match = new RegExp(
    String.raw`^FROM[ \t]+\S+[ \t]+AS[ \t]+${name}[ \t]*$`,
    "im",
  ).exec(dockerfile);
  if (!match) return null;

  const rest = dockerfile.slice(match.index + match[0].length);
  const next = rest.search(/^FROM\s/im);
  return next === -1 ? rest : rest.slice(0, next);
}

describe("production image delivery", () => {
  it("renders the nginx template at startup, so API_UPSTREAM reaches the /api/ proxy", () => {
    const runner = stage("runner");

    expect(runner, "a runner stage").not.toBeNull();
    expect(runner).toMatch(
      /^COPY[ \t]+nginx\.conf\.template[ \t]+\/etc\/nginx\/templates\/default\.conf\.template[ \t]*$/m,
    );
    expect(runner).toMatch(/NGINX_ENTRYPOINT_LOCAL_RESOLVERS=1/);
  });

  it("declares the VITE_* build arguments before the bundle is built", () => {
    const builder = stage("builder");

    expect(builder, "a builder stage").not.toBeNull();
    const build = builder!.search(/^RUN\s.*pnpm build/m);
    expect(build).toBeGreaterThan(-1);

    for (const name of ["VITE_APP_NAME", "VITE_APP_URL", "VITE_API_URL"]) {
      const declared = builder!.search(
        new RegExp(String.raw`^ARG[ \t]+${name}[ \t]*$`, "m"),
      );
      expect(declared, `ARG ${name}`).toBeGreaterThan(-1);
      expect(declared, `ARG ${name} before pnpm build`).toBeLessThan(build);
    }
  });
});
