import { useQueryClient } from "@tanstack/react-query";

import { identityQueryOptions } from "@/features/auth/queries/identity-query";
import type { User } from "@/features/auth/types/user";
import { MyOrdersPage } from "@/features/orders/components/my-orders-page";

import { getApiClient } from "../api-client";

export function MyOrdersRoute({ user }: { user: User }) {
  const queryClient = useQueryClient();
  const apiClient = getApiClient();

  return (
    <main
      className="mx-auto w-full max-w-5xl min-w-0 px-4 py-8"
      data-surface="tinted"
    >
      <MyOrdersPage
        actor={{ id: user.id, role: user.role }}
        client={apiClient}
        // The list remounts with a new user, so no state crosses over.
        key={`${user.id}:${user.role}`}
        // The page guard redirects when the new check finds no session.
        onSessionRefused={() =>
          void queryClient.refetchQueries({
            queryKey: identityQueryOptions(apiClient).queryKey,
          })
        }
      />
    </main>
  );
}
