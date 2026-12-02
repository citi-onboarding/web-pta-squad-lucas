// Keeps the last report of whether an element is in view. Without the browser
// API, or before its first report, the element counts as in view.
export function watchInView(element: Element) {
  let isInView = true;
  const observer =
    typeof IntersectionObserver === "undefined"
      ? null
      : new IntersectionObserver((entries) => {
          isInView = entries.at(-1)!.isIntersecting;
        });

  observer?.observe(element);

  return {
    isInView: () => isInView,
    dispose: () => observer?.disconnect(),
  };
}
