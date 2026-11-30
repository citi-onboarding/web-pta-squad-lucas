export type SceneController = {
  dispose: () => void;
};

export type SceneModule = {
  createScene: (
    stage: HTMLElement,
    canvas: HTMLCanvasElement,
  ) => SceneController;
};

export type LoadScene = () => Promise<SceneModule>;
