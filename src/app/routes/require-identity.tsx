import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";

import { identityQueryOptions } from "@/features/auth/queries/identity-query";
import type { User } from "@/features/auth/types/user";

import { getApiClient } from "../api-client";
import { useConnectionTransition } from "../connection-transition-context";
import { IdentityFailure } from "./identity-failure";
import { useRetainedFailure } from "./use-retained-failure";

type RequireIdentityProps = {
  children: (user: User) => ReactNode;
};

export function RequireIdentity({ children }: RequireIdentityProps) {
  // Entering a page asks the server again instead of trusting cached identity.
  const {
    data: user,
    error,
    isFetchedAfterMount,
    isFetching,
    isSuccess,
    refetch,
  } = useQuery({
    ...identityQueryOptions(getApiClient()),
    refetchOnMount: "always",
  });

  const failure = useRetainedFailure(error, isFetching);
  const { settle } = useConnectionTransition();
  const isDecided = isFetchedAfterMount && (Boolean(error) || isSuccess);

  // The first decision of this page releases a cover that waits for it.
  useEffect(() => {
    if (isDecided) settle();
  }, [isDecided, settle]);

  if (!isFetchedAfterMount) {
    return null;
  }

  if (failure) {
    return (
      <IdentityFailure isRetrying={isFetching} onRetry={() => void refetch()} />
    );
  }

  if (!isSuccess) {
    return null;
  }

  return user ? children(user) : <Navigate replace to="/entrar" />;
}
