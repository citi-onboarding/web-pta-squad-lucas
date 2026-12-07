import { waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { router } from "./router";

function observeTransitions() {
  const original = Object.getOwnPropertyDescriptor(
    document,
    "startViewTransition",
  );
  const start = vi.fn((update: () => Promise<void>) => update());
  Object.defineProperty(document, "startViewTransition", {
    configurable: true,
    value: start,
  });

  return {
    start,
    restore() {
      if (original) {
        Object.defineProperty(document, "startViewTransition", original);
      } else {
        Reflect.deleteProperty(document, "startViewTransition");
      }
    },
  };
}

describe("internal router transitions", () => {
  let observer: ReturnType<typeof observeTransitions> | undefined;

  afterEach(async () => {
    vi.useRealTimers();
    observer?.restore();
    await router.navigate("/", { replace: true });
  });

  it("starts one cross-fade for an internal navigation", async () => {
    await router.navigate("/usuarios", { replace: true });
    observer = observeTransitions();

    await router.navigate("/carga");

    expect(router.state.location.pathname).toBe("/carga");
    expect(observer.start).toHaveBeenCalledTimes(1);
  });

  it("leaves query updates, replacements, history and standalone pages outside the cross-fade", async () => {
    await router.navigate("/clientes", { replace: true });
    observer = observeTransitions();

    await router.navigate("?q=maria");
    expect(router.state.location.search).toBe("?q=maria");
    await router.navigate("/carga", { replace: true });
    expect(
      observer.start,
      "query updates and replacements",
    ).not.toHaveBeenCalled();
    await router.navigate(-1);
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/clientes"),
    );
    expect(observer.start, "browser history").not.toHaveBeenCalled();
    await router.navigate("/entrar");
    await router.navigate("/criar-senha");
    await router.navigate("/");
    await router.navigate("/clientes");

    expect(observer.start).not.toHaveBeenCalled();
  });

  it("releases an unready destination at 1500 ms", async () => {
    await router.navigate("/usuarios", { replace: true });
    observer = observeTransitions();
    vi.useFakeTimers();
    await router.navigate("/carga");
    const pending = observer.start.mock.results[0]?.value;
    expect(pending, "the browser waits for the next frame").toBeDefined();
    let released = false;
    void pending?.then(() => {
      released = true;
    });

    await vi.advanceTimersByTimeAsync(1499);
    expect(released).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(released).toBe(true);
  });

  it("still opens the next page without browser support", async () => {
    await router.navigate("/usuarios", { replace: true });
    await router.navigate("/carga");

    expect(router.state.location.pathname).toBe("/carga");
  });
});
