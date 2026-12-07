import { useMutation, useQueryClient } from "@tanstack/react-query";

import { ModalDialog } from "@/shared/components/modal-dialog";
import type { ApiClient } from "@/shared/lib/api/create-client";
import { getFailureReason } from "@/shared/lib/get-failure-reason";

import { useReportUnauthorized } from "../lib/use-report-unauthorized";
import { createInvitationMutationOptions } from "../queries/user-mutations";
import { usersQueryKey } from "../queries/users-query";
import type { AdminUser, Invitation } from "../types/user";

type RenewInvitationDialogProps = {
  apiClient: ApiClient;
  user: AdminUser;
  onCancel: () => void;
  onRenewed: (invitation: Invitation) => void;
  onUnauthorized: () => void;
};

export function RenewInvitationDialog({
  apiClient,
  user,
  onCancel,
  onRenewed,
  onUnauthorized,
}: RenewInvitationDialogProps) {
  const queryClient = useQueryClient();
  const { mutate, error, isPending } = useMutation(
    createInvitationMutationOptions(apiClient),
  );

  useReportUnauthorized(error, onUnauthorized);

  return (
    <ModalDialog
      dismissible={!isPending}
      footer={
        <>
          <button
            className="border-border-default text-brand-navy hover:bg-surface-hover focus-visible:outline-brand-navy bg-surface-card rounded-lg border px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60"
            disabled={isPending}
            onClick={onCancel}
            type="button"
          >
            Cancelar
          </button>
          <button
            className="bg-action focus-visible:outline-brand-navy hover:bg-action-hover inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60"
            disabled={isPending}
            onClick={() =>
              mutate(user.id, {
                onSuccess: (invitation) => {
                  void queryClient.invalidateQueries({
                    queryKey: usersQueryKey,
                  });
                  onRenewed(invitation);
                },
              })
            }
            type="button"
          >
            {isPending ? (
              <span
                aria-hidden="true"
                className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white motion-reduce:animate-none"
              />
            ) : null}
            {isPending ? "Gerando…" : "Gerar novo link"}
          </button>
        </>
      }
      icon="userPlus"
      onClose={onCancel}
      title="Gerar novo link"
    >
      <p className="text-sm">
        Gerar um novo link para {user.name}? O link anterior deixa de funcionar.
      </p>
      {error ? (
        <div
          className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-900"
          role="alert"
        >
          <p>{getFailureReason(error)}</p>
        </div>
      ) : null}
    </ModalDialog>
  );
}
