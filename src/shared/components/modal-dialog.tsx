import { useEffect, useId, useRef, useState } from "react";
import type { ReactNode } from "react";

import { LineIcon } from "./line-icon";
import type { LineIconName } from "./line-icon";

type ModalDialogProps = {
  title: string;
  dismissible?: boolean;
  onClose: () => void;
  // With an icon, the dialog takes the institutional look: a navy header
  // with the icon in amber, a body and an optional footer of actions.
  icon?: LineIconName;
  footer?: ReactNode;
  children: ReactNode;
};

export function ModalDialog({
  title,
  dismissible = true,
  onClose,
  icon,
  footer,
  children,
}: ModalDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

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
      onClose();
    }
  };

  if (icon) {
    return (
      <dialog
        aria-labelledby={titleId}
        className="border-border-default bg-surface-card m-auto w-[calc(100%-2rem)] max-w-[30rem] overflow-hidden rounded-lg border p-0 shadow-lg backdrop:bg-black/50"
        onCancel={cancel}
        ref={ref}
      >
        <div className="bg-surface-institutional flex min-h-[50px] items-center gap-2.5 px-5 py-2">
          <LineIcon name={icon} />
          <h2 className="text-base font-semibold text-white" id={titleId}>
            {title}
          </h2>
        </div>
        <div className="text-text-primary px-5 py-4">{children}</div>
        {footer ? (
          <div className="border-border-default bg-surface-table-head flex flex-wrap justify-end gap-2 border-t px-5 py-3">
            {footer}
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
