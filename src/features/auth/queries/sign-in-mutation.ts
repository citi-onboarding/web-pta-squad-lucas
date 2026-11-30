import { mutationOptions } from "@tanstack/react-query";

import type { Credentials } from "../api/sign-in";
import type { User } from "../types/user";

export type Authenticate = (credentials: Credentials) => Promise<User>;

export function signInMutationOptions(authenticate: Authenticate) {
  return mutationOptions({
    mutationFn: authenticate,
    networkMode: "always",
  });
}
