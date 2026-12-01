// A point of the viewport, in CSS pixels.
export type ContactPoint = { x: number; y: number };

export type SceneController = {
  // Calms the motion while a sign-in is pending.
  setBusy: (isBusy: boolean) => void;
  // Plays the connection from an instant given by `performance.now()`.
  connect: (startedAt: number) => void;
  // Pulls the plug out of the socket, after sign-out.
  reset: () => void;
  // Where the plug meets the socket.
  contactPoint: () => ContactPoint;
  isDrawable: () => boolean;
  // Shows a kept scene again: at rest, or in the socket before a pull-back.
  rewind: (isConnected: boolean) => void;
  dispose: () => void;
};

// What the screen may ask of the place that holds the scene.
export type StageHandle = {
  isInView: () => boolean;
  // Drops the scene, loaded or still loading, in favor of the static image.
  discard: () => void;
};

export type SceneModule = {
  createScene: (
    stage: HTMLElement,
    canvas: HTMLCanvasElement,
    // The plug starts in the socket, for the return after sign-out.
    options?: { startsConnected?: boolean },
  ) => SceneController;
};

export type LoadScene = () => Promise<SceneModule>;
