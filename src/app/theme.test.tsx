import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";

import { buildUser, handleIdentity, renderAt } from "./testing/router-harness";

const key = "distrilux.theme";

function renderAsSeller() {
  handleIdentity(() => HttpResponse.json(buildUser("SELLER")));
  renderAt("/clientes");
  return screen.findByRole("switch", { name: "Modo escuro" });
}

describe("frame appearance", () => {
  afterEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset.theme;
    document.documentElement.classList.remove("theme-switching");
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("starts light under a dark system preference and remembers the choice across remounts", async () => {
    const matchMedia = (query: string) => ({
      matches: query.includes("prefers-color-scheme: dark"),
    });
    vi.stubGlobal("matchMedia", matchMedia);
    const user = userEvent.setup();
    const appearance = await renderAsSeller();

    expect(appearance).not.toBeChecked();
    await user.click(appearance);
    expect(appearance).toBeChecked();
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
    expect(localStorage.getItem(key)).toBe("dark");

    cleanup();
    expect(await renderAsSeller()).toBeChecked();
  });

  it("can change appearance when storage refuses writes", async () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Storage denied", "SecurityError");
    });
    const appearance = await renderAsSeller();

    await userEvent.setup().click(appearance);

    expect(appearance).toBeChecked();
    expect(localStorage.getItem(key)).toBeNull();
  });

  it("describes the current appearance when its collapsed switch receives focus", async () => {
    const user = userEvent.setup();
    const appearance = await renderAsSeller();

    await user.click(screen.getByRole("button", { name: "Recolher menu" }));
    await user.tab();
    while (document.activeElement !== appearance) {
      expect(document.activeElement).not.toBe(document.body);
      await user.tab();
    }

    expect(await screen.findByRole("tooltip")).toHaveTextContent(
      "Aparência: modo claro",
    );
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });
});
