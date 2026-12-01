import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";

import { demoPeople } from "./demo-people";

// Only the chosen person's e-mail survives a reload, for this tab.
const SESSION_KEY = "distrilux-demo-person";
// Long enough for the scene to settle into its busy pose, like a real answer.
const SIGN_IN_DELAY_MS = 600;

// Keeps the session in the tab's storage, or in memory when it is blocked.
function createSessionStore() {
  let fallback: string | null = null;

  return {
    read() {
      try {
        return window.sessionStorage.getItem(SESSION_KEY);
      } catch {
        return fallback;
      }
    },
    write(email: string | null) {
      fallback = email;
      try {
        if (email) window.sessionStorage.setItem(SESSION_KEY, email);
        else window.sessionStorage.removeItem(SESSION_KEY);
      } catch {
        // The demo still works, only without surviving a reload.
      }
    },
  };
}

function findPerson(email: string | null) {
  const person = demoPeople.find((entry) => entry.email === email);

  if (!person) return null;

  const { id, name, role, erpSellerName } = person;

  return { id, name, email: person.email, role, erpSellerName };
}

function refuse(status: number, path: string): never {
  throw new ApiError("Simulated error answer.", {
    status,
    url: path,
    body: null,
  });
}

// Stands in for the API in memory. It never touches the network and never reads
// a password. Demo pages hold no feature, so only the session is answered.
export function createDemoApiClient(): ApiClient {
  const session = createSessionStore();

  async function answer(path: string, body: unknown) {
    if (path === "api/v1/auth/login") {
      await new Promise((resolve) => setTimeout(resolve, SIGN_IN_DELAY_MS));

      const { email } = body as { email: string };
      const user = findPerson(email) ?? refuse(401, path);

      session.write(user.email);

      return { user };
    }

    if (path === "api/v1/auth/logout") {
      session.write(null);

      return undefined;
    }

    if (path === "api/v1/auth/me") {
      return findPerson(session.read()) ?? refuse(401, path);
    }

    return refuse(404, path);
  }

  return {
    async request(path, { schema, body }) {
      // Answers pass the same contract validation as real ones.
      return schema.parse(await answer(path, body));
    },
  };
}
