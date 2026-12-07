import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import type { ComponentProps } from "react";

import { ModalDialog } from "@/shared/components/modal-dialog";
import type { ApiClient } from "@/shared/lib/api/create-client";
import { getFailureReason } from "@/shared/lib/get-failure-reason";

import { RegistrationConflictError } from "../api/register-user";
import { roleNames } from "../lib/role-names";
import { useReportUnauthorized } from "../lib/use-report-unauthorized";
import { registerUserMutationOptions } from "../queries/user-mutations";
import {
  erpSellerNamesQueryKey,
  erpSellerNamesQueryOptions,
  usersQueryKey,
} from "../queries/users-query";
import type { Invitation, Role } from "../types/user";

type RegistrationDialogProps = {
  apiClient: ApiClient;
  onCancel: () => void;
  onRegistered: (name: string, invitation: Invitation) => void;
  onUnauthorized: () => void;
};

const formId = "registration-form";
const labelClassName = "text-text-primary block text-sm font-medium";
const fieldClassName =
  "border-border-default text-text-primary placeholder:text-text-muted focus-visible:border-focus focus-visible:ring-focus/15 aria-[invalid=true]:border-danger mt-1 block h-10 w-full rounded-md border bg-surface-card px-3 text-sm transition-[border-color,box-shadow] focus-visible:ring-3 focus-visible:outline-none disabled:opacity-60";
const errorClassName = "text-danger mt-1 text-xs";
const helpClassName = "text-text-secondary mt-1 text-xs";

type FieldName = "name" | "email" | "role" | "erpSellerName";
type FieldErrors = Partial<Record<FieldName, string>>;

export function RegistrationDialog({
  apiClient,
  onCancel,
  onRegistered,
  onUnauthorized,
}: RegistrationDialogProps) {
  const queryClient = useQueryClient();
  const [role, setRole] = useState<Role | "">("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const erpSellerNames = useQuery(erpSellerNamesQueryOptions(apiClient));
  const { mutate, error, isPending } = useMutation(
    registerUserMutationOptions(apiClient),
  );
  const isSeller = role === "SELLER";
  // The ERP seller states matter only while the chosen role is seller.
  const loadingNames = isSeller && erpSellerNames.isPending;
  const namesFailure = isSeller ? erpSellerNames.error : null;
  const noErpSeller =
    isSeller && !namesFailure && erpSellerNames.data?.length === 0;
  const sellerBlocked = loadingNames || Boolean(namesFailure) || noErpSeller;
  const conflict = error instanceof RegistrationConflictError ? error : null;
  const otherFailure = error && !conflict ? error : null;

  useReportUnauthorized(error, onUnauthorized);
  useReportUnauthorized(erpSellerNames.error, onUnauthorized);

  // Messages stay next to their fields; the server conflicts do too.
  const messageFor = (field: FieldName) =>
    errors[field] ??
    (conflict?.field === field && field === "email"
      ? "Este e-mail já está cadastrado."
      : conflict?.field === field && field === "erpSellerName"
        ? "Este vendedor do ERP já está ligado a outro usuário."
        : undefined);

  function validate(form: HTMLFormElement): FieldErrors {
    const found: FieldErrors = {};
    const data = new FormData(form);
    const email = form.elements.namedItem("email") as HTMLInputElement;

    if (String(data.get("name")).trim() === "") {
      found.name = "Informe o nome completo.";
    }

    if (email.value.trim() === "") {
      found.email = "Informe o e-mail.";
    } else if (!email.validity.valid) {
      found.email = "Informe um e-mail válido.";
    }

    if (role === "") {
      found.role = "Escolha o perfil de acesso.";
    }

    if (isSeller && String(data.get("erpSellerName") ?? "") === "") {
      found.erpSellerName = "Escolha o vendedor no ERP.";
    }

    return found;
  }

  const handleSubmit: NonNullable<ComponentProps<"form">["onSubmit"]> = (
    event,
  ) => {
    event.preventDefault();

    // The seller choice is not possible yet: the button says so.
    if (sellerBlocked) {
      return;
    }

    const formElement = event.currentTarget;
    const found = validate(formElement);
    setErrors(found);

    const [first] = Object.keys(found);

    if (first) {
      (formElement.elements.namedItem(first) as HTMLElement | null)?.focus();

      return;
    }

    const form = new FormData(formElement);
    const name = String(form.get("name"));

    mutate(
      {
        name,
        email: String(form.get("email")),
        role: role as Role,
        ...(isSeller
          ? { erpSellerName: String(form.get("erpSellerName")) }
          : {}),
      },
      {
        onSuccess: (result) => {
          void queryClient.invalidateQueries({ queryKey: usersQueryKey });

          if (isSeller) {
            void queryClient.invalidateQueries({
              queryKey: erpSellerNamesQueryKey,
            });
          }

          onRegistered(name, result.invitation);
        },
      },
    );
  };

  const clear = (field: FieldName) =>
    setErrors((current) => ({ ...current, [field]: undefined }));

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
            aria-disabled={sellerBlocked || undefined}
            className="bg-action focus-visible:outline-brand-navy hover:bg-action-hover inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60 aria-disabled:cursor-not-allowed aria-disabled:opacity-60"
            disabled={isPending}
            form={formId}
            type="submit"
          >
            {isPending ? (
              <span
                aria-hidden="true"
                className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white motion-reduce:animate-none"
              />
            ) : null}
            {isPending ? "Cadastrando…" : "Cadastrar usuário"}
          </button>
        </>
      }
      icon="userPlus"
      onClose={onCancel}
      title="Cadastrar usuário"
    >
      <form id={formId} noValidate onSubmit={handleSubmit}>
        <div>
          <label className={labelClassName} htmlFor="reg-name">
            Nome completo
          </label>
          <input
            aria-describedby={messageFor("name") ? "name-error" : undefined}
            aria-invalid={Boolean(messageFor("name"))}
            autoComplete="off"
            className={fieldClassName}
            id="reg-name"
            name="name"
            onChange={() => clear("name")}
            placeholder="Ex.: Maria da Silva"
            type="text"
          />
          {messageFor("name") ? (
            <p className={errorClassName} id="name-error">
              {messageFor("name")}
            </p>
          ) : null}
        </div>
        <div className="mt-4">
          <label className={labelClassName} htmlFor="reg-email">
            E-mail
          </label>
          <input
            aria-describedby={messageFor("email") ? "email-error" : undefined}
            aria-invalid={Boolean(messageFor("email"))}
            autoComplete="off"
            className={fieldClassName}
            id="reg-email"
            name="email"
            onChange={() => clear("email")}
            placeholder="nome@distrilux.com.br"
            type="email"
          />
          {messageFor("email") ? (
            <p className={errorClassName} id="email-error">
              {messageFor("email")}
            </p>
          ) : null}
        </div>
        <div className="mt-4">
          <label className={labelClassName} htmlFor="reg-role">
            Perfil de acesso
          </label>
          <select
            aria-describedby={messageFor("role") ? "role-error" : undefined}
            aria-invalid={Boolean(messageFor("role"))}
            className={fieldClassName}
            id="reg-role"
            name="role"
            onChange={(event) => {
              setRole(event.target.value as Role | "");
              clear("role");
              // A seller link never follows the person to another profile.
              clear("erpSellerName");
            }}
            value={role}
          >
            <option value="">Selecione o perfil</option>
            {(Object.keys(roleNames) as Role[]).map((value) => (
              <option key={value} value={value}>
                {roleNames[value]}
              </option>
            ))}
          </select>
          {messageFor("role") ? (
            <p className={errorClassName} id="role-error">
              {messageFor("role")}
            </p>
          ) : null}
        </div>
        {isSeller ? (
          <div className="mt-4">
            <label className={labelClassName} htmlFor="reg-erp-seller">
              Vendedor no ERP
            </label>
            <select
              aria-describedby={
                messageFor("erpSellerName")
                  ? "erp-seller-error"
                  : noErpSeller
                    ? "erp-seller-empty"
                    : "erp-seller-help"
              }
              aria-invalid={Boolean(messageFor("erpSellerName"))}
              className={fieldClassName}
              disabled={loadingNames || Boolean(namesFailure)}
              id="reg-erp-seller"
              name="erpSellerName"
              onChange={() => clear("erpSellerName")}
            >
              <option value="">
                {loadingNames ? "Carregando vendedores…" : "Selecione"}
              </option>
              {(erpSellerNames.data ?? []).map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
            {messageFor("erpSellerName") ? (
              <p className={errorClassName} id="erp-seller-error">
                {messageFor("erpSellerName")}
              </p>
            ) : null}
            <p className={helpClassName} id="erp-seller-help">
              O vínculo define a carteira de clientes que a pessoa poderá
              acessar.
            </p>
            {namesFailure ? (
              <div className="mt-2 text-sm">
                <div className="text-danger" role="alert">
                  <p>Não foi possível carregar os vendedores do ERP.</p>
                  <p>{getFailureReason(namesFailure)}</p>
                </div>
                <button
                  className="border-border-default text-brand-navy hover:bg-surface-hover mt-2 rounded-md border px-3 py-1.5 text-xs font-medium"
                  onClick={() => void erpSellerNames.refetch()}
                  type="button"
                >
                  Tentar novamente
                </button>
              </div>
            ) : null}
            {noErpSeller ? (
              <p className={helpClassName} id="erp-seller-empty">
                Nenhum vendedor do ERP disponível. Aguarde a próxima
                sincronização.
              </p>
            ) : null}
          </div>
        ) : null}
        <p className={`${helpClassName} mt-4`}>
          Depois do cadastro, o sistema gera um link para criar a senha. Você o
          copia e entrega à pessoa: nenhum e-mail é enviado.
        </p>
        {otherFailure ? (
          <div
            className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-900"
            role="alert"
          >
            <p>{getFailureReason(otherFailure)}</p>
          </div>
        ) : null}
      </form>
    </ModalDialog>
  );
}
