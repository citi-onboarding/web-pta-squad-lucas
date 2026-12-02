export const reducedMotionQuery = "(prefers-reduced-motion: reduce)";

// A browser without the media query API states no preference.
export const prefersReducedMotion = () =>
  window.matchMedia?.(reducedMotionQuery).matches ?? false;
