import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";

import { signIn } from "@/features/auth/api/sign-in";
import { SignInScreen } from "@/features/auth/components/sign-in-screen";
import { identityQueryOptions } from "@/features/auth/queries/identity-query";

import { getApiClient } from "../api-client";
import { useConnectionTransition } from "../connection-transition-context";
import { getDemoMode } from "../demo-mode-slot";
import { destinationFor } from "../role-access";
import { useIdentity } from "../use-identity";

export function SignInRoute() {
  const queryClient = useQueryClient();
  const { data: user } = useIdentity();
  const apiClient = getApiClient();
  const location = useLocation();
  const navigate = useNavigate();
  // Read once: history keeps `state` across a reload, so it is cleared below.
  const [createdEmail] = useState(() => {
    const state = location.state as { createdEmail?: unknown } | null;

    return typeof state?.createdEmail === "string" ? state.createdEmail : null;
  });

  const transition = useConnectionTransition();
  // Read once, then cleared below, so that only this arrival is a return.
  const [isReturn] = useState(transition.isReturnPending);
  const showsForm = !user;
  // The stage has painted its picture: the 3D scene, or the static image.
  const [isStagePainted, setStagePainted] = useState(false);

  useEffect(() => {
    transition.consumeReturn();
  }, [transition]);

  useEffect(() => {
    if (showsForm && isStagePainted) transition.settle();
  }, [isStagePainted, showsForm, transition]);

  useEffect(() => {
    if (createdEmail !== null) {
      navigate(location.pathname, { replace: true, state: null });
    }
    // Runs once, right after the first render that read the state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (user) {
    return <Navigate replace to={destinationFor(user.role)} />;
  }

  const { queryKey } = identityQueryOptions(apiClient);
  const demo = getDemoMode();

  return (
    <SignInScreen
      authenticate={async (credentials) => {
        const signedIn = await signIn(apiClient, credentials);

        await queryClient.cancelQueries({ queryKey });

        return signedIn;
      }}
      createdEmail={createdEmail}
      entry={isReturn ? "signed-out" : undefined}
      onContact={transition.flash}
      onStagePainted={() => setStagePainted(true)}
      renderShortcuts={
        demo
          ? ({ isPending, signInAs }) => (
              <demo.SignInOptions isPending={isPending} onChoose={signInAs} />
            )
          : undefined
      }
      onReveal={async (signedIn) => {
        // A pending anonymous answer must not overwrite the signed-in user.
        await queryClient.cancelQueries({ queryKey });
        transition.reveal();
        queryClient.setQueryData(queryKey, signedIn);
      }}
    />
  );
}
