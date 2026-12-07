import { useEffect, useRef, useState } from "react";

import { ModalDialog } from "@/shared/components/modal-dialog";

import { primaryButton, secondaryButton } from "./proposal-styles";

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
      <p className="mt-2 text-sm">
        As alterações feitas na proposta ainda não foram salvas.
      </p>
      <div className="mt-4 flex flex-wrap justify-end gap-3">
        <button
          className={secondaryButton}
          onClick={onKeep}
          ref={keepRef}
          type="button"
        >
          Continuar editando
        </button>
        <button className={primaryButton} onClick={onDiscard} type="button">
          Descartar alterações
        </button>
      </div>
    </ModalDialog>
  );
}
