import { useEffect, useState } from "react";
import type { CSSProperties, ReactNode } from "react";

import { ConnectionTransitionContext } from "./connection-transition-context";
import { createTransitionController } from "./connection-transition-controller";
import type { Cover } from "./connection-transition-controller";
import "./connection-transition.css";

// The prototype's circle: large enough for its opaque part to cover the screen
// from wherever the contact happens.
function flashBox({ x, y }: { x: number; y: number }) {
  const radius =
    Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    ) * 1.75;

  return {
    left: x - radius,
    top: y - radius,
    width: 2 * radius,
    height: 2 * radius,
  };
}

function ConnectionCover({ cover }: { cover: Cover }) {
  const isFading = cover.state === "fading";
  // The dark cover moves by the animations of the style sheet, timed from here.
  const style: CSSProperties & Record<`--${string}`, string> =
    cover.kind === "dark"
      ? { "--enter": `${cover.enterMs}ms`, "--leave": `${cover.fadeMs}ms` }
      : {
          opacity: isFading ? 0 : 1,
          transition: isFading
            ? `opacity ${cover.fadeMs}ms ${cover.easing}`
            : "none",
        };

  return (
    <div
      aria-hidden="true"
      className={`connection-cover connection-cover-${cover.kind}`}
      data-kind={cover.kind}
      data-state={cover.state}
      data-testid="connection-cover"
      style={{ pointerEvents: "none", ...style }}
    >
      {cover.point ? (
        <div
          className="connection-cover-flash-circle"
          style={flashBox(cover.point)}
        />
      ) : null}
    </div>
  );
}

// Sits above the router, so that it stays while the pages change under it.
export function ConnectionTransitionProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [cover, setCover] = useState<Cover | null>(null);
  const [controller] = useState(() => createTransitionController(setCover));

  useEffect(() => controller.dispose, [controller]);

  return (
    <ConnectionTransitionContext value={controller.transition}>
      {children}
      {cover ? <ConnectionCover cover={cover} key={cover.id} /> : null}
    </ConnectionTransitionContext>
  );
}
