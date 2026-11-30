export type SceneController = {
  // Calms the motion while a sign-in is pending.
  setBusy: (isBusy: boolean) => void;
  dispose: () => void;
};

export type SceneModule = {
  createScene: (
    stage: HTMLElement,
    canvas: HTMLCanvasElement,
  ) => SceneController;
};

export type LoadScene = () => Promise<SceneModule>;
