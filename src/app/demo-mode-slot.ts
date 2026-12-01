import type { ComponentType } from "react";

import type { User } from "@/features/auth/types/user";
import type { ApiClient } from "@/shared/lib/api/create-client";

// What a demonstration build adds to the application. This file ships in every
// build and holds no demo content.
export type DemoMode = {
  // Stands in for the API client of the whole application.
  createApiClient: () => ApiClient;
  // The extra way in, below the sign-in form.
  SignInOptions: ComponentType<{
    isPending: boolean;
    onChoose: (email: string) => void;
  }>;
  // Shown above every internal page.
  Notice: ComponentType;
  roleTitle: (user: User) => string | undefined;
};

let loaded: DemoMode | null = null;

export const getDemoMode = () => loaded;

export function setDemoMode(demo: DemoMode) {
  loaded = demo;
}
