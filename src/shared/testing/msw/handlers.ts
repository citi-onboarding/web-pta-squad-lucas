import { http, HttpResponse } from "msw";
import type { HttpHandler } from "msw";

import { env } from "@/shared/lib/env/env";

// Every signed-in page shows the ERP sync badge, so its open endpoint has a
// default answer; tests that care about it override it with `server.use`.
export const handlers: HttpHandler[] = [
  http.get(
    new URL("api/v1/sync/status", `${env.VITE_API_URL}/`).toString(),
    () =>
      HttpResponse.json({
        lastSuccessfulSyncAt: "2026-11-27T17:05:00.000Z",
        running: false,
        erpAvailable: true,
      }),
  ),
  http.get(
    new URL("api/v1/overdue-customers", `${env.VITE_API_URL}/`).toString(),
    () => HttpResponse.json({ sellers: [], items: [] }),
  ),
  http.get(
    new URL("api/v1/orders/mine", `${env.VITE_API_URL}/`).toString(),
    () => HttpResponse.json({ orders: [], nextCursor: null }),
  ),
];
