// Cross-fades between two pages. The next page renders nothing until its
// identity check answers (ADR-0001), so the browser keeps the previous picture
// on screen until the new frame mounts, instead of showing a blank screen.

// Never hold the picture longer than this, whatever the next page does.
const LIMIT_MS = 1500;

let reveal: (() => void) | null = null;

export function pageReady() {
  reveal?.();
  reveal = null;
}

export function startPageTransition(navigate: () => void) {
  document.startViewTransition(
    () =>
      new Promise<void>((resolve) => {
        reveal = resolve;
        setTimeout(resolve, LIMIT_MS);
        navigate();
      }),
  );
}
