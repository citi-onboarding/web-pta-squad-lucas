// A point of the viewport, in CSS pixels.
export type ContactPoint = { x: number; y: number };

export type SceneController = {
  // Calms the motion while a sign-in is pending.
  setBusy: (isBusy: boolean) => void;
  // Plays the connection from an instant given by `performance.now()`.
  connect: (startedAt: number) => void;
  // Where the plug meets the socket.
  contactPoint: () => ContactPoint;
  isDrawable: () => boolean;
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
  ) => SceneController;
};

export type LoadScene = () => Promise<SceneModule>;
