// Runs one callback per animation frame, only while the stage is in view, the
// page is visible and the loop is not paused.
export function createFrameLoop(stage: Element, onFrame: () => void) {
  // Unknown until the observer answers, right after it starts observing.
  let isInView = false;
  let handle: number | null = null;
  let isPaused = false;

  const tick = () => {
    onFrame();
    handle = requestAnimationFrame(tick);
  };
  const stop = () => {
    if (handle !== null) cancelAnimationFrame(handle);
    handle = null;
  };
  const sync = () => {
    if (isPaused || !isInView || document.hidden) stop();
    else handle ??= requestAnimationFrame(tick);
  };
  const observer = new IntersectionObserver((entries) => {
    // Several changes may arrive together: the last one is current.
    isInView = entries.at(-1)!.isIntersecting;
    sync();
  });

  observer.observe(stage);
  document.addEventListener("visibilitychange", sync);

  return {
    isRunning: () => handle !== null,
    setPaused(paused: boolean) {
      isPaused = paused;
      sync();
    },
    dispose() {
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      stop();
    },
  };
}
