import { useEffect, useState } from "react";

import { ModalDialog } from "@/shared/components/modal-dialog";

import { formatDateTime } from "../lib/format-date-time";

type InvitationLinkDialogProps = {
  name: string;
  token: string;
  expiresAt: string;
  // A new registration or a renewed link.
  origin: "register" | "renew";
  onClose: () => void;
};

export function InvitationLinkDialog({
  name,
  token,
  expiresAt,
  origin,
  onClose,
}: InvitationLinkDialogProps) {
  const [copyResult, setCopyResult] = useState<"copied" | "refused" | null>(
    null,
  );
  const link = `${window.location.origin}/criar-senha#${token}`;

  // The confirmation of a copy fades after a moment.
  useEffect(() => {
    if (copyResult !== "copied") {
      return;
    }

    const timer = setTimeout(() => setCopyResult(null), 2500);

    return () => clearTimeout(timer);
  }, [copyResult]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopyResult("copied");
    } catch {
      setCopyResult("refused");
    }
  }

  return (
    <ModalDialog
      footer={
        <>
          <button
            className="border-border-default text-brand-navy hover:bg-surface-hover focus-visible:outline-brand-navy bg-surface-card rounded-lg border px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
            onClick={onClose}
            type="button"
          >
            Concluir
          </button>
          <button
            className={`focus-visible:outline-brand-navy inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 ${
              copyResult === "copied"
                ? "bg-success"
                : "bg-action hover:bg-action-hover"
            }`}
            onClick={() => void copy()}
            type="button"
          >
            {copyResult === "copied" ? (
              <svg
                aria-hidden="true"
                className="size-4"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2.25"
                viewBox="0 0 24 24"
              >
                <path d="m5 12 5 5L20 7" />
              </svg>
            ) : null}
            {copyResult === "copied" ? "Link copiado" : "Copiar link de acesso"}
          </button>
        </>
      }
      icon="userPlus"
      onClose={onClose}
      title={origin === "register" ? "Usuário cadastrado" : "Novo link gerado"}
    >
      <div
        className="flex gap-3 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-900"
        role="status"
      >
        <svg
          aria-hidden="true"
          className="text-success mt-0.5 size-4 shrink-0"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.75"
          viewBox="0 0 24 24"
        >
          <path d="M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM9 12l2 2 4-4" />
        </svg>
        <p>
          {origin === "register"
            ? `Cadastro de ${name} concluído.`
            : `Novo link gerado para ${name}. O link anterior deixou de funcionar.`}
        </p>
      </div>
      <p className="text-text-secondary mt-3 text-sm">
        Entregue este link a {name} para criar a senha. Nenhum e-mail foi
        enviado.
      </p>
      <label className="sr-only" htmlFor="invitation-link">
        Link de convite
      </label>
      <input
        className="border-border-default bg-surface-muted text-text-primary focus-visible:border-focus mt-3 block h-10 w-full rounded-md border px-3 text-sm focus-visible:outline-none"
        id="invitation-link"
        onFocus={(event) => event.currentTarget.select()}
        readOnly
        value={link}
      />
      <p className="text-text-secondary mt-2 text-xs">
        Vale até {formatDateTime(expiresAt)} e só pode ser usado uma vez. Por
        segurança, ele não será mostrado de novo.
      </p>
      <p className="text-danger mt-2 min-h-4 text-xs" role="status">
        {copyResult === "refused"
          ? "Não foi possível copiar. Selecione o link e copie manualmente."
          : null}
      </p>
    </ModalDialog>
  );
}
