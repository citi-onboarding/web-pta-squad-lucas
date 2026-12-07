import type { HTMLAttributes } from "react";

import type { Theme } from "./use-theme";
import "./theme-toggle.css";

type ThemeToggleProps = HTMLAttributes<HTMLButtonElement> & {
  theme: Theme;
  onToggle: () => void;
};

// A glass bulb: lit in the light theme, out in the dark one.
export function ThemeToggle({
  theme,
  onToggle,
  ...handlers
}: ThemeToggleProps) {
  const dark = theme === "dark";

  return (
    <button
      aria-checked={dark}
      aria-label="Modo escuro"
      className="theme-toggle"
      onClick={onToggle}
      role="switch"
      type="button"
      {...handlers}
    >
      <span aria-hidden="true" className="theme-bulb" data-lit={!dark}>
        <span className="theme-bulb-halo" />
        <span className="theme-bulb-glass">
          <span className="theme-bulb-warmth" />
          <span className="theme-bulb-filament" />
        </span>
        <span className="theme-bulb-base" />
      </span>
      <span className="theme-copy">
        <span>Aparência</span>
        <small>{dark ? "Modo escuro" : "Modo claro"}</small>
      </span>
    </button>
  );
}
