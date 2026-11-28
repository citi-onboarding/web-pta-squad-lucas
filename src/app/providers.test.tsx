import { render, screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { server } from "@/shared/testing/msw/server";
import { apiUrl } from "@/shared/testing/test-api-client";

import { AppProviders } from "./providers";

describe("AppProviders", () => {
  it("composes routing, server-state, and the API client", async () => {
    server.use(
      http.get(apiUrl("api/v1/sync/status"), () =>
        HttpResponse.json({
          lastSuccessfulSyncAt: "2026-11-27T17:05:00.000Z",
          running: false,
          erpAvailable: true,
        }),
      ),
    );

    render(<AppProviders />);

    expect(
      screen.getByRole("heading", {
        name: /start with enforced architecture/i,
      }),
    ).toBeInTheDocument();
    expect(
      await screen.findByText(/Sincronizado com o ERP em/),
    ).toBeInTheDocument();
  });
});
