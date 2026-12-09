import { useEffect, useState } from "react";

// Protects unsaved changes from what would discard them on this screen. Leaving
// the page inside the application is protected by the application's router.
export function useUnsavedGuard(hasUnsavedChanges: boolean) {
  // What the person asked for, held until the changes are given up.
  const [held, setHeld] = useState<{ run: () => void }>();

  // The browser asks in its own words before a reload or a close.
  useEffect(() => {
    if (!hasUnsavedChanges) {
      return;
    }

    // Some browsers ask only when returnValue is set.
    const ask = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", ask);

    return () => window.removeEventListener("beforeunload", ask);
  }, [hasUnsavedChanges]);

  return {
    isAsking: held !== undefined,
    // Answers whether the action ran at once.
    runUnlessUnsaved(run: () => void) {
      if (hasUnsavedChanges) {
        setHeld({ run });

        return false;
      }

      run();

      return true;
    },
    keep() {
      setHeld(undefined);
    },
    discard() {
      setHeld(undefined);
      held?.run();
    },
  };
}
