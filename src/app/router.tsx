import { createBrowserRouter } from "react-router-dom";
import type { RouteObject } from "react-router-dom";

import { AppLayout } from "./routes/app-layout";
import { HomePage } from "./routes/home-page";
import { NotFoundPage } from "./routes/not-found-page";
import { RouteErrorPage } from "./routes/route-error-page";
import { SyncRunsPage } from "./routes/sync-runs-page";

export const routes: RouteObject[] = [
  {
    element: <AppLayout />,
    // Outside the shell there is nothing to share the screen with.
    errorElement: (
      <div className="flex min-h-screen flex-col">
        <RouteErrorPage />
      </div>
    ),
    children: [
      {
        path: "/",
        element: <HomePage />,
        errorElement: <RouteErrorPage />,
      },
      {
        path: "/sincronizacao",
        element: <SyncRunsPage />,
        errorElement: <RouteErrorPage />,
      },
      {
        path: "*",
        element: <NotFoundPage />,
      },
    ],
  },
];

export const router = createBrowserRouter(routes);
