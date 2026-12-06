import { Link, useParams } from "react-router-dom";

import type { User } from "@/features/auth/types/user";
import { LastSyncBadge } from "@/features/erp-sync/components/last-sync-badge";
import { shortId } from "@/features/orders/lib/format";

import { getApiClient } from "../api-client";
import { AppShell } from "../layout/app-shell";
import { tracksOwnOrders } from "../role-access";

// Provisional: the detail and its request arrive with cycle 3.
export function MyOrderRoute({ user }: { user: User }) {
  const { id = "" } = useParams();

  return (
    <AppShell banner={<LastSyncBadge apiClient={getApiClient()} />} user={user}>
      <main className="mx-auto w-full max-w-5xl px-4 py-8">
        {tracksOwnOrders(user.role) ? (
          <>
            <Link className="underline" to="/pedidos">
              Voltar aos pedidos
            </Link>
            <h1 className="mt-4 text-2xl font-semibold">
              {`Pedido ${shortId(id)}`}
            </h1>
          </>
        ) : (
          <h1 className="text-2xl font-semibold">
            Você não tem acesso a esta página
          </h1>
        )}
      </main>
    </AppShell>
  );
}
