// @vitest-environment node
// jsdom's FormData and File do not survive Node's fetch: the part arrives with
// the name "blob" and no content. This wire test therefore runs in Node.
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { z } from "zod";

import { server } from "@/shared/testing/msw/server";

import { createApiClient } from "./create-client";

describe("createApiClient multipart upload", () => {
  it("delivers the file to the server as multipart/form-data", async () => {
    let contentType: string | null = null;
    let body = "";
    server.use(
      http.post("https://api.example.com/uploads", async ({ request }) => {
        contentType = request.headers.get("Content-Type");
        body = await request.text();
        return HttpResponse.json({});
      }),
    );
    const client = createApiClient({ baseUrl: "https://api.example.com" });
    const form = new FormData();
    form.append(
      "file",
      new File(["%PDF-1.7 test"], "order.pdf", { type: "application/pdf" }),
    );

    await client.request("uploads", {
      method: "POST",
      body: form,
      schema: z.object({}),
    });

    expect(contentType).toMatch(/^multipart\/form-data; boundary=/);
    expect(body).toContain('name="file"; filename="order.pdf"');
    expect(body).toContain("Content-Type: application/pdf");
    expect(body).toContain("%PDF-1.7 test");
  });
});
