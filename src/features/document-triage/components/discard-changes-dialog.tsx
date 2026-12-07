import { useEffect, useRef, useState } from "react";

import { ModalDialog } from "@/shared/components/modal-dialog";

import { WarningIcon } from "./proposal-icons";
import { discardButton, keepButton } from "./proposal-styles";

type DiscardChangesDialogProps = {
  onKeep: () => void;
  onDiscard: () => void;
};

export function DiscardChangesDialog({
  onKeep,
  onDiscard,
}: DiscardChangesDialogProps) {
  const keepRef = useRef<HTMLButtonElement>(null);
  const [opener] = useState(() => document.activeElement);

  // The safe answer is focused first; closing gives the focus back.
  useEffect(() => {
    keepRef.current?.focus();

    return () => {
      if (opener instanceof HTMLElement && opener.isConnected) {
        opener.focus();
      }
    };
  }, [opener]);

  return (
    <ModalDialog onClose={onKeep} title="Descartar as alterações do contrato?">
      {/* Marks the dialog for its look (globals.css) and comes first on
          screen, above the title. */}
      <span
        aria-hidden="true"
        className="bg-proposal-attention-soft text-proposal-attention-ink -order-1 mb-2.5 inline-flex size-10 items-center justify-center self-start rounded-full"
        data-proposal-dialog=""
      >
        <WarningIcon size={20} />
      </span>
      <p className="text-ink-soft mt-2">
        As alterações feitas na proposta ainda não foram salvas.
      </p>
      <div className="mt-5 flex flex-wrap justify-end gap-2.5">
        <button
          className={keepButton}
          onClick={onKeep}
          ref={keepRef}
          type="button"
        >
          Continuar editando
        </button>
        <button className={discardButton} onClick={onDiscard} type="button">
          Descartar alterações
        </button>
      </div>
    </ModalDialog>
  );
}
