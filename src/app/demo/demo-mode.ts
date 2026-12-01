// Everything of the demonstration mode is reached through this module, which
// only a build made with the demo setting contains.
import type { DemoMode } from "../demo-mode-slot";
import { createDemoApiClient } from "./demo-api-client";
import { DemoNotice } from "./demo-notice";
import { demoPeople } from "./demo-people";
import { DemoSignIn } from "./demo-sign-in";

export const demoMode: DemoMode = {
  createApiClient: createDemoApiClient,
  SignInOptions: DemoSignIn,
  Notice: DemoNotice,
  roleTitle: (user) =>
    demoPeople.find((person) => person.email === user.email)?.title,
};
