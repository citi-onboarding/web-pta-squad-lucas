import { useEffect, useState } from "react";
import type { ReactNode, SyntheticEvent } from "react";
import { NavLink } from "react-router-dom";

import { prefersReducedMotion } from "@/features/auth/lib/prefers-reduced-motion";
import { BrandMark } from "@/features/auth/components/brand-mark";
import type { User } from "@/features/auth/types/user";
import { roleNames } from "@/features/user-administration/lib/role-names";
import { getFailureReason } from "@/shared/lib/get-failure-reason";

import { useConnectionTransition } from "../connection-transition-context";
import { rolePages } from "../role-access";
import { useSignOut } from "../use-sign-out";
import { NavIcon } from "./nav-icon";
import { pageReady } from "./page-transition";
import { ThemeToggle } from "./theme-toggle";
import { useTheme } from "./use-theme";
import "./app-shell.css";
import "./shell-energize.css";

function initials(name: string) {
  const words = name.trim().split(/\s+/);

  return [words[0], words.length > 1 ? words.at(-1) : undefined]
    .map((word) => word?.[0] ?? "")
    .join("")
    .toUpperCase();
}

// How long the entrance lasts before every trace of it is removed.
const ENERGIZE_MS = 1000;

const collapsedKey = "distrilux.menu-collapsed";

// The choice is a convenience: a browser that refuses storage still works.
function readCollapsed() {
  try {
    return localStorage.getItem(collapsedKey) === "true";
  } catch {
    return false;
  }
}

function storeCollapsed(collapsed: boolean) {
  try {
    localStorage.setItem(collapsedKey, String(collapsed));
  } catch {
    // Kept for this page only.
  }
}

type Tooltip = { label: string; top: number; left: number };

type AppShellProps = {
  user: User;
  // Shown at the end of the header of every page, such as the ERP status.
  status: ReactNode;
  children: ReactNode;
};

// The frame of every internal page: side menu, person and sign-out.
export function AppShell({ user, status, children }: AppShellProps) {
  const { coverSignOut, isEntryPending, consumeEntry } =
    useConnectionTransition();
  const {
    mutate: signOut,
    error,
    isPending,
  } = useSignOut({
    beforeClearing: coverSignOut,
  });
  const roleTitle = roleNames[user.role];

  // Read once on the way in: only the frame that follows a sign-in is
  // energized, never a reload, a restored session or a move between pages.
  const [energized, setEnergized] = useState(
    () => isEntryPending() && !prefersReducedMotion(),
  );
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const [tooltip, setTooltip] = useState<Tooltip | null>(null);
  const { theme, toggle: toggleTheme } = useTheme();

  // The entry is used up by this frame, and the effect leaves no trace.
  useEffect(() => {
    consumeEntry();

    if (!energized) return;

    const timer = window.setTimeout(() => setEnergized(false), ENERGIZE_MS);

    return () => window.clearTimeout(timer);
  }, [consumeEntry, energized]);

  // A new frame on screen ends the transition that was waiting for it.
  useEffect(() => pageReady(), []);

  useEffect(() => {
    if (!tooltip) return;

    const dismiss = (event: KeyboardEvent) => {
      if (event.key === "Escape") setTooltip(null);
    };

    window.addEventListener("keydown", dismiss);
    return () => window.removeEventListener("keydown", dismiss);
  }, [tooltip]);

  function toggle() {
    storeCollapsed(!collapsed);
    setCollapsed(!collapsed);
    setTooltip(null);
  }

  // Handlers that name an icon of the collapsed menu.
  function tooltipFor(label: string, iconOnly = collapsed) {
    const show = (event: SyntheticEvent<HTMLElement>) => {
      if (!iconOnly) return;

      const box = event.currentTarget.getBoundingClientRect();
      setTooltip({
        label,
        top: box.top + box.height / 2,
        left: box.right + 14,
      });
    };
    const hide = () => setTooltip(null);

    return {
      onBlur: hide,
      onFocus: show,
      onMouseEnter: show,
      onMouseLeave: hide,
    };
  }

  const toggleLabel = collapsed ? "Expandir menu" : "Recolher menu";

  return (
    <div
      className="shell"
      data-collapsed={collapsed}
      data-energize={energized || undefined}
    >
      <header className="shell-side">
        <div className="shell-head">
          <BrandMark />
          <button
            aria-label={toggleLabel}
            className="shell-toggle"
            onClick={toggle}
            type="button"
            {...tooltipFor(toggleLabel)}
          >
            <svg aria-hidden="true" viewBox="0 0 24 24">
              <path d="M4 5h16v14H4zM9.5 5v14" />
            </svg>
          </button>
        </div>
        <nav aria-label="Menu principal">
          <ul>
            {rolePages[user.role].map(({ path, title }) => (
              <li key={path}>
                <NavLink to={path} {...tooltipFor(title)}>
                  <NavIcon path={path} />
                  <span>{title}</span>
                </NavLink>
              </li>
            ))}
          </ul>
          <div className="theme-row">
            <ThemeToggle
              onToggle={toggleTheme}
              theme={theme}
              {...tooltipFor(
                theme === "dark"
                  ? "Aparência: modo escuro"
                  : "Aparência: modo claro",
              )}
            />
          </div>
          <div className="shell-user">
            <span aria-hidden="true" className="shell-avatar">
              {initials(user.name)}
            </span>
            <p>
              <strong title={user.name}>{user.name}</strong>
              <span>{roleTitle}</span>
            </p>
            {/* Pending until the cover hides the page and the data is cleared. */}
            <button
              disabled={isPending}
              className="shell-sign-out"
              onClick={() => signOut()}
              type="button"
              {...tooltipFor("Sair", true)}
            >
              <svg aria-hidden="true" viewBox="0 0 24 24">
                <path d="M14 4h6v16h-6M15 12H4m4-4-4 4 4 4" />
              </svg>
              <span>Sair</span>
            </button>
          </div>
        </nav>
        {error ? (
          <div className="shell-error" role="alert">
            <p>Não foi possível sair. Você continua conectado.</p>
            <p>{getFailureReason(error)}</p>
          </div>
        ) : null}
        {tooltip ? (
          <span
            className="shell-tooltip"
            role="tooltip"
            style={{ top: tooltip.top, left: tooltip.left }}
          >
            {tooltip.label}
          </span>
        ) : null}
      </header>
      <div className="shell-content">
        <div className="shell-header">{status}</div>
        {children}
      </div>
      {energized ? (
        <svg aria-hidden="true" className="shell-energy">
          <rect height="100%" pathLength={100} rx="12" width="100%" />
        </svg>
      ) : null}
    </div>
  );
}
