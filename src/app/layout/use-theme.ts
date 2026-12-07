import { useCallback, useState } from "react";

export type Theme = "light" | "dark";

export const themeKey = "distrilux.theme";

// The attribute is set before the first paint (see `index.html`), so it is
// the one source of truth and the state below only follows it.
function readTheme(): Theme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

function storeTheme(theme: Theme) {
  try {
    localStorage.setItem(themeKey, theme);
  } catch {
    // The choice is kept for this page only.
  }
}

// Surfaces ease between themes only while the switch happens, so that no
// other transition of the page is changed.
const switchingClass = "theme-switching";
const switchingMs = 360;

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(readTheme);

  const toggle = useCallback(() => {
    const root = document.documentElement;
    const next: Theme = readTheme() === "dark" ? "light" : "dark";

    root.classList.add(switchingClass);
    root.dataset.theme = next;
    window.setTimeout(() => root.classList.remove(switchingClass), switchingMs);
    storeTheme(next);
    setTheme(next);
  }, []);

  return { theme, toggle };
}
