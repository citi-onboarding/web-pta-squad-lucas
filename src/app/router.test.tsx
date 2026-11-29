import { render, screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import type { NonIndexRouteObject, RouteObject } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { server } from "@/shared/testing/msw/server";
import { apiUrl } from "@/shared/testing/test-api-client";
import { TestProviders } from "@/shared/testing/test-providers";

import { routes } from "./router";

const SYNCED_MESSAGE =
  /Sincronizado com o ERP em \d{2}\/\d{2}\/\d{4} \d{2}:\d{2}/;

function renderRoute(path: string, tree: RouteObject[] = routes) {
  const router = createMemoryRouter(tree, { initialEntries: [path] });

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

  describe("when a route fails", () => {
    const failing = () => {
      throw new Response(null, { status: 503, statusText: "Unavailable" });
    };

    beforeEach(() => {
      vi.spyOn(console, "error").mockImplementation(() => undefined);
    });

    afterEach(() => {
      vi.restoreAllMocks();
    });

    it("shows the sync status above the route error page when a child route throws", async () => {
      const shell = routes[0] as NonIndexRouteObject;
      const tree: RouteObject[] = [
        {
          ...shell,
          children: shell.children?.map((child) =>
            child.path === "/" ? { ...child, loader: failing } : child,
          ),
        },
      ];

      renderRoute("/", tree);

      expect(
        await screen.findByRole("heading", { name: "Something went wrong" }),
      ).toBeInTheDocument();
      const status = await screen.findByText(SYNCED_MESSAGE);
      const heading = screen.getByRole("heading", {
        name: "Something went wrong",
      });

      expect(
        status.compareDocumentPosition(heading) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });

    it("shows the route error page when the shell itself throws", async () => {
      const shell = routes[0] as NonIndexRouteObject;

      renderRoute("/", [{ ...shell, loader: failing }]);

      expect(
        await screen.findByRole("heading", { name: "Something went wrong" }),
      ).toBeInTheDocument();
      expect(screen.queryByText(SYNCED_MESSAGE)).not.toBeInTheDocument();
    });
  });
});
