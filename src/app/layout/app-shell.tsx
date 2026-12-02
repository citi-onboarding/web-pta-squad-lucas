import type { ReactNode } from "react";
import { NavLink } from "react-router-dom";

import { BrandMark } from "@/features/auth/components/brand-mark";
import type { User } from "@/features/auth/types/user";
import { roleNames } from "@/features/user-administration/lib/role-names";
import { getFailureReason } from "@/shared/lib/get-failure-reason";

import { useConnectionTransition } from "../connection-transition-context";
import { rolePages } from "../role-access";
import { useSignOut } from "../use-sign-out";
import { NavIcon } from "./nav-icon";
import "./app-shell.css";

function initials(name: string) {
  const words = name.trim().split(/\s+/);

  return [words[0], words.length > 1 ? words.at(-1) : undefined]
    .map((word) => word?.[0] ?? "")
    .join("")
    .toUpperCase();
}

type AppShellProps = {
  user: User;
  // Notices shown above every page, such as the ERP status.
  banner: ReactNode;
  children: ReactNode;
};

// The frame of every internal page: side menu, person and sign-out.
export function AppShell({ user, banner, children }: AppShellProps) {
  const { coverSignOut } = useConnectionTransition();
  const {
    mutate: signOut,
    error,
    isPending,
  } = useSignOut({
    beforeClearing: coverSignOut,
  });
  const roleTitle = roleNames[user.role];

  return (
    <div className="shell">
      <header className="shell-side">
        <BrandMark />
        <nav aria-label="Menu principal">
          <ul>
            {rolePages[user.role].map(({ path, title }) => (
              <li key={path}>
                <NavLink to={path}>
                  <NavIcon path={path} />
                  <span>{title}</span>
                </NavLink>
              </li>
            ))}
          </ul>
          <div className="shell-user">
            <span aria-hidden="true" className="shell-avatar">
              {initials(user.name)}
            </span>
            <p>
              <strong>{user.name}</strong>
              <span>{roleTitle}</span>
            </p>
            {/* Pending until the cover hides the page and the data is cleared. */}
            <button
              disabled={isPending}
              onClick={() => signOut()}
              type="button"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24">
                <path d="M14 4h6v16h-6M15 12H4m4-4-4 4 4 4" />
              </svg>
              Sair
            </button>
          </div>
        </nav>
        {error ? (
          <div className="shell-error" role="alert">
            <p>Não foi possível sair. Você continua conectado.</p>
            <p>{getFailureReason(error)}</p>
          </div>
        ) : null}
      </header>
      <div className="shell-content">
        {banner}
        {children}
      </div>
    </div>
  );
}
