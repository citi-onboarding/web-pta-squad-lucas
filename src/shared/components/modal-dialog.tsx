import { useEffect, useId, useRef, useState } from "react";
import type { ReactNode } from "react";

import { LineIcon } from "./line-icon";
import type { LineIconName } from "./line-icon";

// Lets the footer close the dialog through its exit: `then` runs once the
// dialog has faded out, in place of `onClose`.
export type ModalDialogControls = {
  close: (then?: () => void) => void;
  closing: boolean;
};

// Matches the `data-closing` duration below.
const EXIT_MS = 90;

const prefersReducedMotion = () =>
  window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;

type ModalDialogProps = {
  title: string;
  dismissible?: boolean;
  onClose: () => void;
  // With an icon, the dialog takes the institutional look: a navy header
  // with the icon in amber, a body and an optional footer of actions.
  icon?: LineIconName;
  footer?: ReactNode | ((controls: ModalDialogControls) => ReactNode);
  // The dialog fades out before `onClose` runs, on Escape and on the footer's
  // `close`. Without it, closing is immediate.
  animateExit?: boolean;
  // A wide dialog fits a form with context beside the field.
  size?: "default" | "wide";
  // A short rise on entering, for a compact confirmation.
  shortRise?: boolean;
  // Names a discreet close button at the end of the header; without it the
  // header has no close button.
  closeLabel?: string;
  // Holds the dialog within the viewport: the body scrolls between a fixed
  // header and footer.
  fitViewport?: boolean;
  children: ReactNode;
};

export function ModalDialog({
  title,
  dismissible = true,
  onClose,
  icon,
  footer,
  animateExit = false,
  size = "default",
  shortRise = false,
  closeLabel,
  fitViewport = false,
  children,
}: ModalDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  // What runs once the exit ends; set while the dialog fades out.
  const [exit, setExit] = useState<{ then: () => void } | null>(null);
  const closing = exit !== null;

  useEffect(() => {
    if (!exit) {
      return;
    }

    const timer = setTimeout(exit.then, EXIT_MS);

    return () => clearTimeout(timer);
  }, [exit]);

  const close = (then: () => void = onClose) => {
    if (!animateExit || prefersReducedMotion()) {
      then();
      return;
    }

    setExit((current) => current ?? { then });
  };

  // The control that opened the dialog, read while rendering, before the
  // dialog takes the focus: the person returns to it on closing.
  const [opener] = useState(() => document.activeElement);

  useEffect(() => {
    return () => {
      if (opener instanceof HTMLElement && opener.isConnected) {
        opener.focus();
      }
    };
  }, [opener]);

  useEffect(() => {
    const dialog = ref.current;

    if (!dialog || dialog.open) {
      return;
    }

    if (typeof dialog.showModal === "function") {
      dialog.showModal();
    } else {
      dialog.setAttribute("open", "");
    }
  }, []);

  // Chromium honors a prevented `cancel` only twice, so the key is blocked too.
  // The listener sits on the document because a disabled button loses focus.
  useEffect(() => {
    if (dismissible) {
      return;
    }

    const blockEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
      }
    };

    document.addEventListener("keydown", blockEscape, true);

    return () => document.removeEventListener("keydown", blockEscape, true);
  }, [dismissible]);

  const cancel = (event: { preventDefault: () => void }) => {
    event.preventDefault();

    if (dismissible) {
      close();
    }
  };

  const actions =
    typeof footer === "function" ? footer({ close, closing }) : footer;

  if (icon) {
    return (
      <dialog
        aria-labelledby={titleId}
        className={`bg-surface-card m-auto w-[calc(100%-2rem)] ${size === "wide" ? "max-w-[35rem]" : "max-w-[30rem]"} overflow-hidden rounded-xl border-0 p-0 shadow-2xl transition-[opacity,translate] duration-200 ease-out backdrop:bg-[#0b1633]/25 backdrop:backdrop-blur-[3px] backdrop:transition-opacity backdrop:duration-200 data-closing:translate-y-1 data-closing:opacity-0 data-closing:duration-[90ms] data-closing:ease-out data-closing:backdrop:opacity-0 data-closing:backdrop:duration-[90ms] motion-reduce:transition-none motion-reduce:backdrop:transition-none ${shortRise ? "starting:translate-y-1" : "starting:translate-y-2"} starting:opacity-0 starting:backdrop:opacity-0 ${fitViewport ? "max-h-[calc(100dvh-2rem)] flex-col open:flex" : ""}`}
        data-closing={closing || undefined}
        onCancel={cancel}
        ref={ref}
      >
        <div className="bg-surface-institutional flex min-h-[50px] items-center gap-2.5 px-5 py-2">
          <LineIcon name={icon} />
          <h2 className="text-base font-semibold text-white" id={titleId}>
            {title}
          </h2>
          {closeLabel ? (
            <button
              aria-label={closeLabel}
              className="text-on-navy-muted -mr-2 ml-auto inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-md transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-white motion-reduce:transition-none"
              disabled={closing}
              onClick={() => close()}
              type="button"
            >
              <svg
                aria-hidden="true"
                className="size-4.5"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                viewBox="0 0 24 24"
              >
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          ) : null}
        </div>
        <div
          className={`text-text-primary px-5 py-4 ${fitViewport ? "min-h-0 overflow-y-auto" : ""}`}
        >
          {children}
        </div>
        {actions ? (
          <div className="border-border-default bg-surface-table-head flex flex-wrap justify-end gap-2 border-t px-5 py-3">
            {actions}
          </div>
        ) : null}
      </dialog>
    );
  }

  return (
    <dialog
      aria-labelledby={titleId}
      className="bg-background text-foreground m-auto w-[calc(100%-2rem)] max-w-md rounded-lg border border-zinc-500 p-5"
      onCancel={cancel}
      ref={ref}
    >
      <h2 className="text-lg font-semibold" id={titleId}>
        {title}
      </h2>
      {children}
    </dialog>
  );
}
