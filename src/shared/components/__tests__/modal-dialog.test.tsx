// Change redesign-user-administration, requirement "Focus returns when a
// dialog closes": the shared dialog gives the focus back to its opener.
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ModalDialog } from "../modal-dialog";

function Host({
  dismissible = true,
  withIcon = false,
  onClose = () => undefined,
}: {
  dismissible?: boolean;
  withIcon?: boolean;
  onClose?: () => void;
}) {
  const [isOpen, setOpen] = useState(false);

  return (
    <div>
      <button onClick={() => setOpen(true)} type="button">
        Open dialog
      </button>
      {isOpen ? (
        <ModalDialog
          dismissible={dismissible}
          icon={withIcon ? "userPlus" : undefined}
          onClose={() => {
            onClose();
            setOpen(false);
          }}
          title="Sample title"
        >
          <p>Body text</p>
          <button
            onClick={() => {
              onClose();
              setOpen(false);
            }}
            type="button"
          >
            Cancel
          </button>
        </ModalDialog>
      ) : null}
    </div>
  );
}

async function openByKeyboard(props: Parameters<typeof Host>[0] = {}) {
  const view = render(<Host {...props} />);
  const opener = screen.getByRole("button", { name: "Open dialog" });
  const user = userEvent.setup();

  opener.focus();
  await user.keyboard("{Enter}");

  return {
    ...view,
    opener,
    user,
    dialog: await screen.findByRole("dialog", { name: "Sample title" }),
  };
}

const cancelEvent = (dialog: HTMLElement) => {
  const event = new Event("cancel", { cancelable: true });

  fireEvent(dialog, event);

  return event;
};

describe.each([
  ["plain", false],
  ["institutional", true],
])("%s modal dialog", (_look, withIcon) => {
  it("is named by its title", async () => {
    const { dialog } = await openByKeyboard({ withIcon });

    expect(
      within(dialog).getByRole("heading", { name: "Sample title" }),
    ).toBeInTheDocument();
  });

  it("returns the focus to the control that opened it when the Cancel button closes it", async () => {
    const { opener, user, dialog } = await openByKeyboard({ withIcon });

    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });

  it("returns the focus to the opener on Escape, stopping the native close", async () => {
    const { opener, dialog } = await openByKeyboard({ withIcon });

    const event = cancelEvent(dialog);

    expect(event.defaultPrevented).toBe(true);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });
});

describe("modal dialog focus return, edge cases", () => {
  it("stays open and keeps the focus inside when it is not dismissible", async () => {
    const onClose = vi.fn();
    const { dialog } = await openByKeyboard({
      dismissible: false,
      withIcon: true,
      onClose,
    });

    const event = cancelEvent(dialog);

    expect(event.defaultPrevented).toBe(true);
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog", { name: "Sample title" })).toBe(dialog);
  });

  it("does not move the focus to an opener that left the page", async () => {
    const { opener, dialog, unmount } = await openByKeyboard({
      withIcon: true,
    });
    opener.remove();

    expect(() => cancelEvent(dialog)).not.toThrow();
    expect(opener).not.toHaveFocus();
    unmount();
  });
});

// Change s3-07-web-finance-queue: the forward dialog fades in and out.
// Opens the dialog as a screen does and records how it was closed.
function AnimatedHost({ onClosed }: { onClosed: (how: string) => void }) {
  const [open, setOpen] = useState(true);

  return open ? (
    <ModalDialog
      animateExit
      footer={({ close, closing }) => (
        <>
          <button disabled={closing} onClick={() => close()} type="button">
            Cancelar
          </button>
          <button
            disabled={closing}
            onClick={() =>
              close(() => {
                onClosed("sent");
                setOpen(false);
              })
            }
            type="button"
          >
            Enviar
          </button>
        </>
      )}
      icon="wallet"
      onClose={() => {
        onClosed("cancelled");
        setOpen(false);
      }}
      title="Encaminhar"
    >
      <p>Conteúdo</p>
    </ModalDialog>
  ) : null;
}

describe("modal dialog with an animated exit", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("fades out before closing on cancel", async () => {
    const onClosed = vi.fn();
    render(<AnimatedHost onClosed={onClosed} />);
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: "Cancelar" }));

    const dialog = screen.getByRole("dialog", { name: "Encaminhar" });
    expect(dialog).toHaveAttribute("data-closing");
    expect(screen.getByRole("button", { name: "Enviar" })).toBeDisabled();
    expect(onClosed).not.toHaveBeenCalled();

    await waitFor(() => expect(onClosed).toHaveBeenCalledWith("cancelled"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("runs the follow-up of a send after the exit", async () => {
    const onClosed = vi.fn();
    render(<AnimatedHost onClosed={onClosed} />);
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: "Enviar" }));

    expect(screen.getByRole("dialog")).toHaveAttribute("data-closing");
    expect(onClosed).not.toHaveBeenCalled();
    await waitFor(() => expect(onClosed).toHaveBeenCalledWith("sent"));
    expect(onClosed).toHaveBeenCalledTimes(1);
  });

  // The browser fires `cancel` on the dialog when Escape is pressed.
  it("fades out on Escape too", async () => {
    const onClosed = vi.fn();
    render(<AnimatedHost onClosed={onClosed} />);

    fireEvent(
      screen.getByRole("dialog"),
      new Event("cancel", { cancelable: true }),
    );

    expect(screen.getByRole("dialog")).toHaveAttribute("data-closing");
    await waitFor(() => expect(onClosed).toHaveBeenCalledWith("cancelled"));
  });

  it("closes at once when the person prefers reduced motion", async () => {
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query === "(prefers-reduced-motion: reduce)",
    }));
    const onClosed = vi.fn();
    render(<AnimatedHost onClosed={onClosed} />);
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(onClosed).toHaveBeenCalledWith("cancelled");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
