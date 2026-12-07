import { createContext, useContext } from "react";

import type { ContactPoint } from "@/features/auth/types/scene";

// What the routes ask of the layer that covers the screen between pages.
export type ConnectionTransition = {
  // The flash of the contact, growing from a point of the viewport.
  flash: (point: ContactPoint) => void;
  // The destination is about to be placed under the cover.
  reveal: () => void;
  // The page under the cover has shown its first outcome.
  settle: () => void;
  // "Sair" was confirmed and identity is about to be cleared.
  coverSignOut: () => Promise<void>;
  isReturnPending: () => boolean;
  consumeReturn: () => void;
  // The frame about to appear follows a successful sign-in, once.
  isEntryPending: () => boolean;
  consumeEntry: () => void;
};

const nothing = () => {};

// Routes rendered without the provider simply have no transition.
export const ConnectionTransitionContext = createContext<ConnectionTransition>({
  flash: nothing,
  reveal: nothing,
  settle: nothing,
  coverSignOut: () => Promise.resolve(),
  isReturnPending: () => false,
  consumeReturn: nothing,
  isEntryPending: () => false,
  consumeEntry: nothing,
});

export const useConnectionTransition = () =>
  useContext(ConnectionTransitionContext);
