import { useEffect, useRef } from "react";
import type { RefObject } from "react";

import { startConnectionClock } from "../lib/connection-clock";
import type {
  ContactPoint,
  SceneController,
  StageHandle,
} from "../types/scene";
import type { User } from "../types/user";

const prefersReducedMotion = () =>
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

type UseConnectionOptions = {
  sceneRef: RefObject<SceneController | null>;
  stageRef: RefObject<StageHandle | null>;
  onContact?: (point: ContactPoint) => void;
  onReveal: (user: User) => void;
};

// What happens once the server accepts the credentials (design D5).
export function useConnection({
  sceneRef,
  stageRef,
  onContact,
  onReveal,
}: UseConnectionOptions) {
  const clockRef = useRef<ReturnType<typeof startConnectionClock>>(null);

  // Leaving the screen cancels what has not happened yet.
  useEffect(() => () => clockRef.current?.cancel(), []);

  return (user: User) => {
    const scene = sceneRef.current;

    // A scene that is not ready by now is not wanted any more.
    if (!scene) stageRef.current?.discard();

    const isSkipped =
      !scene ||
      !scene.isDrawable() ||
      !stageRef.current?.isInView() ||
      document.hidden ||
      prefersReducedMotion();

    if (isSkipped) {
      onReveal(user);

      return;
    }

    const clock = startConnectionClock({
      onContact: () => {
        // The scene may have been released since the acceptance.
        const point = sceneRef.current?.contactPoint();

        if (point) onContact?.(point);
      },
      onReveal: () => onReveal(user),
    });

    clockRef.current = clock;
    scene.connect(clock.startedAt);
  };
}
