import { describe, expect, it } from "vitest";

import { readRepositoryFile } from "./read-repository-file";

// Comments are not directives, so they are dropped before reading the blocks.
const config = readRepositoryFile("nginx.conf.template").replace(/#.*$/gm, "");

// Returns the body of the first block opened by `header`, braces balanced.
function blockBody(source: string, header: RegExp) {
  const match = header.exec(source);
  if (!match) return null;

  const start = source.indexOf("{", match.index + match[0].length - 1) + 1;
  let depth = 1;

  for (let index = start; index < source.length; index++) {
    if (source[index] === "{") depth++;
    if (source[index] === "}") depth--;
    if (depth === 0) return source.slice(start, index);
  }

  return null;
}

// Removes nested blocks, leaving only the directives of this level.
function ownDirectives(body: string) {
  let flat = body;
  let previous;

  do {
    previous = flat;
    flat = flat.replace(/\{[^{}]*\}/g, "");
  } while (flat !== previous);

  return flat;
}

describe("static delivery of module scripts", () => {
  const assets = blockBody(config, /location\s+\/assets\/\s*\{/);
  const modules =
    assets === null
      ? null
      : blockBody(assets, /location\s+~\*?\s+\\\.mjs\$\s*\{/);

  it("serves .mjs files under /assets/ as JavaScript, so the PDF.js worker loads", () => {
    expect(modules, "a .mjs location nested under /assets/").not.toBeNull();
    expect(modules).toMatch(/types\s*\{\s*text\/javascript\s+mjs\s*;\s*\}/);
  });

  it("keeps the immutable cache and the 404 for missing module scripts", () => {
    expect(modules).toMatch(
      /add_header\s+Cache-Control\s+"public, max-age=31536000, immutable"\s*;/,
    );
    expect(modules).toMatch(/try_files\s+\$uri\s+=404\s*;/);
  });

  it("does not replace the inherited MIME map outside that location", () => {
    const server = blockBody(config, /server\s*\{/);

    expect(server).not.toBeNull();
    expect(ownDirectives(server!)).not.toMatch(/\btypes\b/);
    expect(ownDirectives(assets ?? "")).not.toMatch(/\btypes\b/);
  });
});

describe("same-origin API proxy", () => {
  const api = blockBody(config, /location\s+\/api\/\s*\{/);

  it("proxies /api/ to the configured upstream, so the session cookie stays first-party", () => {
    expect(api, "an /api/ location").not.toBeNull();
    expect(api).toMatch(/set\s+\$api_upstream\s+\$\{API_UPSTREAM\}\s*;/);
    expect(api).toMatch(/proxy_pass\s+\$api_upstream\s*;/);
  });

  it("resolves the upstream per request, so a redeployed API is found again", () => {
    expect(api).toMatch(/resolver\s+\$\{NGINX_LOCAL_RESOLVERS\}/);
  });
});

// Change s3-09-web-customer-refresh, requirement "Long refresh through the web
// server" and design D8.
describe("long customer refresh through the API proxy", () => {
  const refresh = blockBody(
    config,
    /location\s+~\s+\^\/api\/v1\/customers\/\[\^\/\]\+\/refresh\$\s*\{/,
  );
  const api = blockBody(config, /location\s+\/api\/\s*\{/);

  it("has its own location, matched by a regular expression so it wins over /api/", () => {
    expect(refresh, "a refresh location").not.toBeNull();
  });

  it("keeps the request open for 5 minutes while the backend works", () => {
    expect(refresh).toMatch(/proxy_read_timeout\s+300s\s*;/);
  });

  it("proxies to the same upstream, resolved per request, with the same headers", () => {
    expect(refresh).toMatch(/resolver\s+\$\{NGINX_LOCAL_RESOLVERS\}/);
    expect(refresh).toMatch(/set\s+\$api_upstream\s+\$\{API_UPSTREAM\}\s*;/);
    expect(refresh).toMatch(/proxy_pass\s+\$api_upstream\s*;/);

    for (const header of [
      /proxy_set_header\s+Host\s+\$host\s*;/,
      /proxy_set_header\s+X-Forwarded-For\s+\$proxy_add_x_forwarded_for\s*;/,
      /proxy_set_header\s+X-Forwarded-Proto\s+\$http_x_forwarded_proto\s*;/,
    ]) {
      expect(refresh).toMatch(header);
    }
  });

  it("leaves every other /api/ address with the default wait", () => {
    expect(api, "an /api/ location").not.toBeNull();
    expect(api).not.toMatch(/proxy_read_timeout/);
  });
});
