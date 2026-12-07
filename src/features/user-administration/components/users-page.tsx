import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { LineIcon } from "@/shared/components/line-icon";
import { SearchField } from "@/shared/components/search-field";
import { SectionHeader } from "@/shared/components/section-header";
import { selectClass } from "@/shared/components/toolbar-controls";
import type { ApiClient } from "@/shared/lib/api/create-client";
import { getFailureReason } from "@/shared/lib/get-failure-reason";

import { formatDateTime } from "../lib/format-date-time";
import { roleIcons, roleNames } from "../lib/role-names";
import { useReportUnauthorized } from "../lib/use-report-unauthorized";
import { usersQueryOptions } from "../queries/users-query";
import type { AdminUser, Role } from "../types/user";
import { InvitationLinkDialog } from "./invitation-link-dialog";
import { RegistrationDialog } from "./registration-dialog";
import { RenewInvitationDialog } from "./renew-invitation-dialog";
import { parseAbsolute } from "@/shared/lib/datetime";

type Dialog =
  | { kind: "register" }
  | { kind: "renew"; user: AdminUser }
  | {
      kind: "link";
      origin: "register" | "renew";
      name: string;
      token: string;
      expiresAt: string;
    };

const head = "px-4 py-2.5 font-medium";

type SortKey = "recent" | "oldest";

const sortLabels: Record<SortKey, string> = {
  recent: "Acesso mais recente primeiro",
  oldest: "Acesso mais antigo primeiro",
};

// Names and e-mails are matched without caring for case or accents.
function normalize(text: string) {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

// Only a login is recorded, so "access" here is the last sign-in. An invited
// person who never signed in has none.
function loginTime(user: AdminUser) {
  return user.lastLoginAt ? parseAbsolute(user.lastLoginAt) : null;
}

function sortUsers(users: AdminUser[], sort: SortKey) {
  const direction = sort === "recent" ? -1 : 1;

  // Array#sort is stable, so ties keep the order of the list.
  return [...users].sort((a, b) => {
    const left = loginTime(a);
    const right = loginTime(b);

    if (left === right) return 0;
    // Never signed in: first when the oldest comes first, last otherwise.
    if (left === null) return -direction;
    if (right === null) return direction;

    return (left - right) * direction;
  });
}

// A cell whose content folds away smoothly when its row is filtered out. The
// padding and the rule live inside, so that nothing is left behind. The height
// follows a soft curve, the fade is quicker and the text slides a little; rows
// that come back do so one after the other.
function Cell({
  hidden,
  delay,
  children,
  className = "",
}: {
  hidden: boolean;
  // Wait before showing the cell again, so the rows come back in a cascade.
  delay: number;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <td className="p-0 align-middle">
      <div
        className={`grid transition-[grid-template-rows,opacity] duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
          hidden
            ? "grid-rows-[0fr] opacity-0 [transition-duration:380ms,160ms]"
            : "grid-rows-[1fr] opacity-100 [transition-duration:380ms,260ms]"
        }`}
        style={{ transitionDelay: hidden ? "0ms" : `${delay}ms` }}
      >
        <div className="overflow-hidden">
          <div
            className={`border-border-default flex min-h-[61px] items-center border-b px-4 py-3 transition-transform duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
              hidden ? "-translate-x-2" : "translate-x-0"
            } ${className}`}
            style={{ transitionDelay: hidden ? "0ms" : `${delay}ms` }}
          >
            {children}
          </div>
        </div>
      </div>
    </td>
  );
}

// The state of the account, in words; the dot only repeats it.
function lastAccess(user: AdminUser) {
  if (user.status === "INVITATION_EXPIRED") {
    return { text: "Convite vencido", dot: "bg-danger", muted: false };
  }

  if (user.status === "INVITED") {
    return {
      text: user.invitationExpiresAt
        ? `Convite pendente até ${formatDateTime(user.invitationExpiresAt)}`
        : "Convite pendente",
      dot: "bg-brand-amber",
      muted: false,
    };
  }

  return user.lastLoginAt
    ? { text: formatDateTime(user.lastLoginAt), dot: null, muted: false }
    : { text: "Nunca acessou", dot: null, muted: true };
}

function initials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const first = words[0]?.[0] ?? "";
  const last = words.length > 1 ? (words.at(-1)?.[0] ?? "") : "";

  return (first + last).toUpperCase();
}

type UsersPageProps = {
  apiClient: ApiClient;
  // The person using the page, marked in the list.
  currentUserId: string;
  onUnauthorized: () => void;
};

export function UsersPage({
  apiClient,
  currentUserId,
  onUnauthorized,
}: UsersPageProps) {
  const users = useQuery(usersQueryOptions(apiClient));
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const closeDialog = () => setDialog(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState<Role | "">("");
  const [sort, setSort] = useState<SortKey>("recent");
  const everyone = users.data ?? [];
  // Every row stays in the table: the ones that do not match fold away, so
  // that typing makes them leave and come back smoothly.
  const list = sortUsers(everyone, sort);
  const query = normalize(searchTerm.trim());
  const matches = (user: AdminUser) =>
    (!roleFilter || user.role === roleFilter) &&
    (query === "" ||
      normalize(user.name).includes(query) ||
      normalize(user.email).includes(query));
  const shown = list.filter(matches).length;
  const isFiltering = searchTerm.trim() !== "" || roleFilter !== "";

  useReportUnauthorized(users.error, onUnauthorized);

  return (
    <main
      className="mx-auto w-full max-w-5xl min-w-0 px-4 py-8"
      data-surface="tinted"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-brand-navy text-3xl font-semibold tracking-tight">
            Usuários
          </h1>
          <p className="text-text-secondary mt-1 text-sm">
            Gerencie os usuários e seus acessos ao portal.
          </p>
        </div>
        <button
          className="bg-brand-amber text-brand-navy focus-visible:outline-brand-navy inline-flex min-h-10 items-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors [--color-brand-navy:#0b1633] hover:bg-[#f7b84d] focus-visible:outline-2 focus-visible:outline-offset-2 motion-reduce:transition-none"
          onClick={() => setDialog({ kind: "register" })}
          type="button"
        >
          <LineIcon name="userPlus" tone="navy" />
          Cadastrar usuário
        </button>
      </div>

      <section
        aria-labelledby="users-title"
        className="border-border-default bg-surface-card mt-8 overflow-hidden rounded-lg border"
      >
        <SectionHeader
          aside={
            users.isSuccess
              ? isFiltering
                ? `${shown} de ${everyone.length} usuários`
                : everyone.length === 1
                  ? "1 usuário"
                  : `${everyone.length} usuários`
              : undefined
          }
          icon="users"
          title="Usuários cadastrados"
          titleId="users-title"
        />

        {users.isSuccess && everyone.length > 0 ? (
          <div className="border-border-default flex flex-col gap-3 border-b px-4 py-2.5 sm:flex-row sm:flex-wrap sm:items-center">
            <SearchField
              label="Buscar por nome ou e-mail"
              onChange={setSearchTerm}
              value={searchTerm}
            />
            <select
              aria-label="Perfil de acesso"
              className={selectClass}
              onChange={(event) =>
                setRoleFilter(event.target.value as Role | "")
              }
              value={roleFilter}
            >
              <option value="">Todos os perfis</option>
              {(Object.keys(roleNames) as Role[]).map((role) => (
                <option key={role} value={role}>
                  {roleNames[role]}
                </option>
              ))}
            </select>
            <select
              aria-label="Ordenar por"
              className={`${selectClass} sm:ml-auto`}
              onChange={(event) => setSort(event.target.value as SortKey)}
              value={sort}
            >
              {(Object.keys(sortLabels) as SortKey[]).map((key) => (
                <option key={key} value={key}>
                  {sortLabels[key]}
                </option>
              ))}
            </select>
          </div>
        ) : null}

        {users.isPending ? (
          <>
            <p className="sr-only" role="status">
              Carregando usuários…
            </p>
            <div
              aria-hidden="true"
              className="animate-pulse motion-reduce:animate-none"
            >
              {[0, 1, 2, 3].map((row) => (
                <div
                  className="border-border-default flex h-[61px] items-center gap-4 border-b px-4 last:border-b-0"
                  key={row}
                >
                  <div className="bg-surface-track size-8 rounded-full" />
                  <div>
                    <div className="bg-surface-track h-4 w-40 rounded" />
                    <div className="bg-surface-track mt-2 h-3 w-52 rounded" />
                  </div>
                  <div className="bg-surface-track ml-auto h-4 w-24 rounded" />
                </div>
              ))}
            </div>
          </>
        ) : null}

        {users.isError ? (
          <div className="p-4">
            <div
              className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-900"
              role="alert"
            >
              <p className="font-semibold">
                Não foi possível carregar os usuários.
              </p>
              <p className="mt-1">{getFailureReason(users.error)}</p>
              <button
                className="mt-3 rounded-lg border border-current px-3 py-1.5 font-medium transition-colors hover:bg-red-100"
                onClick={() => void users.refetch()}
                type="button"
              >
                Tentar novamente
              </button>
            </div>
          </div>
        ) : null}

        {users.isSuccess && list.length === 0 ? (
          <p className="text-text-muted px-4 py-8 text-center text-sm">
            Nenhum usuário cadastrado.
          </p>
        ) : null}

        {users.isSuccess && list.length > 0 ? (
          <div
            aria-label="Lista de usuários"
            className="focus-visible:outline-brand-navy animate-results-in relative overflow-x-auto focus-visible:outline-2 focus-visible:-outline-offset-2 motion-reduce:animate-none"
            role="region"
            tabIndex={0}
          >
            <table className="w-full min-w-3xl text-left text-sm">
              <caption className="sr-only">Usuários cadastrados</caption>
              <thead className="border-border-default bg-surface-table-head text-text-secondary border-b text-xs">
                <tr>
                  <th className={head} scope="col">
                    Usuário
                  </th>
                  <th className={head} scope="col">
                    Perfil de acesso
                  </th>
                  <th className={head} scope="col">
                    Vendedor no ERP
                  </th>
                  <th className={head} scope="col">
                    Último acesso
                  </th>
                  <th className="w-40" scope="col">
                    <span className="sr-only">Ações</span>
                  </th>
                </tr>
              </thead>
              <tbody
                className="animate-results-in motion-reduce:animate-none"
                key={sort}
              >
                {list.map((user) => {
                  const access = lastAccess(user);
                  const hidden = !matches(user);
                  // The place among the rows on show, for the cascade.
                  const delay =
                    Math.min(
                      list.slice(0, list.indexOf(user)).filter(matches).length,
                      8,
                    ) * 30;

                  return (
                    <tr
                      aria-hidden={hidden || undefined}
                      className="hover:bg-surface-hover transition-colors motion-reduce:transition-none"
                      inert={hidden}
                      key={user.id}
                    >
                      <Cell delay={delay} hidden={hidden}>
                        <div className="flex items-center gap-3">
                          <span
                            aria-hidden="true"
                            className="bg-surface-selected text-brand-navy flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold"
                          >
                            {initials(user.name)}
                          </span>
                          <div className="min-w-0">
                            <p className="font-medium [overflow-wrap:anywhere]">
                              {user.name}
                              {user.id === currentUserId ? (
                                <span className="text-text-secondary font-normal">
                                  {" "}
                                  (você)
                                </span>
                              ) : null}
                            </p>
                            <p className="text-text-secondary text-xs [overflow-wrap:anywhere]">
                              {user.email}
                            </p>
                          </div>
                        </div>
                      </Cell>
                      <Cell delay={delay} hidden={hidden}>
                        <span className="inline-flex items-center gap-2">
                          <LineIcon name={roleIcons[user.role]} tone="navy" />
                          {roleNames[user.role]}
                        </span>
                      </Cell>
                      <Cell
                        className="[overflow-wrap:anywhere]"
                        delay={delay}
                        hidden={hidden}
                      >
                        {user.erpSellerName || "—"}
                      </Cell>
                      <Cell
                        className={`tabular-nums ${access.muted ? "text-text-secondary" : ""}`}
                        delay={delay}
                        hidden={hidden}
                      >
                        <span className="inline-flex items-center gap-2">
                          {access.dot ? (
                            <span
                              aria-hidden="true"
                              className={`size-1.5 shrink-0 rounded-full ${access.dot}`}
                            />
                          ) : null}
                          {access.text}
                        </span>
                      </Cell>
                      <Cell
                        className="justify-end"
                        delay={delay}
                        hidden={hidden}
                      >
                        {user.status === "ACTIVE" ? null : (
                          <button
                            className="border-border-default text-brand-navy hover:bg-surface-hover focus-visible:outline-brand-navy bg-surface-card rounded-md border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 motion-reduce:transition-none"
                            onClick={() => setDialog({ kind: "renew", user })}
                            type="button"
                          >
                            Gerar novo link
                          </button>
                        )}
                      </Cell>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {shown === 0 ? (
              <p
                className="animate-results-in text-text-muted border-border-default border-t px-4 py-8 text-center text-sm motion-reduce:animate-none"
                role="status"
              >
                Nenhum usuário encontrado.
              </p>
            ) : null}
          </div>
        ) : null}
      </section>

      <p className="text-text-secondary mt-3 text-xs">
        Não há autocadastro. Cada vendedor é ligado ao vendedor do ERP, que
        define a carteira.
      </p>

      {dialog?.kind === "register" ? (
        <RegistrationDialog
          apiClient={apiClient}
          onUnauthorized={onUnauthorized}
          onCancel={closeDialog}
          onRegistered={(name, invitation) =>
            setDialog({ kind: "link", origin: "register", name, ...invitation })
          }
        />
      ) : null}
      {dialog?.kind === "renew" ? (
        <RenewInvitationDialog
          apiClient={apiClient}
          onUnauthorized={onUnauthorized}
          onCancel={closeDialog}
          onRenewed={(invitation) =>
            setDialog({
              kind: "link",
              origin: "renew",
              name: dialog.user.name,
              ...invitation,
            })
          }
          user={dialog.user}
        />
      ) : null}
      {dialog?.kind === "link" ? (
        <InvitationLinkDialog
          expiresAt={dialog.expiresAt}
          name={dialog.name}
          onClose={closeDialog}
          origin={dialog.origin}
          token={dialog.token}
        />
      ) : null}
    </main>
  );
}
