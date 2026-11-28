import { render, screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { beforeEach, describe, expect, it } from "vitest";

import { server } from "@/shared/testing/msw/server";
import { apiUrl } from "@/shared/testing/test-api-client";
import { TestProviders } from "@/shared/testing/test-providers";

import { routes } from "./router";

const SYNCED_MESSAGE =
  /Sincronizado com o ERP em \d{2}\/\d{2}\/\d{4} \d{2}:\d{2}/;

function renderRoute(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });

  return render(
    <TestProviders>
      <RouterProvider router={router} />
    </TestProviders>,
  );
}

describe("application router", () => {
  beforeEach(() => {
    server.use(
      http.get(apiUrl("api/v1/sync/status"), () =>
        HttpResponse.json({
          lastSuccessfulSyncAt: "2026-11-27T17:05:00.000Z",
          running: false,
          erpAvailable: true,
        }),
      ),
    );
  });

  it("renders the home route with the sync status on top", async () => {
    renderRoute("/");

    expect(
      screen.getByRole("heading", {
        name: /start with enforced architecture/i,
      }),
    ).toBeInTheDocument();
    expect(await screen.findByText(SYNCED_MESSAGE)).toBeInTheDocument();
  });

  it("renders the not-found route with the sync status on top", async () => {
    renderRoute("/missing-route");

    expect(
      screen.getByRole("heading", { name: "Page not found" }),
    ).toBeInTheDocument();
    expect(await screen.findByText(SYNCED_MESSAGE)).toBeInTheDocument();
  });
});
