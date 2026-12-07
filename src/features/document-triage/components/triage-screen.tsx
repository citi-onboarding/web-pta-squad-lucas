import { useMutation } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import type { FormEvent } from "react";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";

import { checkFile } from "../lib/check-file";
import { getFailureMessage } from "../lib/failure-message";
import { useUnsavedGuard } from "../lib/use-unsaved-guard";
import { triageMutationOptions } from "../queries/triage-mutation";
import type { CustomerReader } from "../types/customer-search";
import { DiscardChangesDialog } from "./discard-changes-dialog";
import { TriageDocument } from "./triage-document";
import { TriageFilePicker } from "./triage-file-picker";
import { TriageProposal } from "./triage-proposal";

type TriageScreenProps = {
  apiClient: ApiClient;
  // Lets the application check the session again when the triage is refused.
  onUnauthorized: () => void;
  // Only a sales manager may register a contract; the backend enforces it.
  canRegisterContracts?: boolean;
  // Who searches customers for the contract form.
  reader?: CustomerReader;
  // The contract is, or may be, stored: the application refreshes its list.
  onContractRegistered?: () => void;
  // Lets the application ask before the person leaves with unsaved changes.
  // Must keep its identity between renders.
  onUnsavedChange?: (hasUnsavedChanges: boolean) => void;
};

export function TriageScreen({
  apiClient,
  onUnauthorized,
  canRegisterContracts = false,
  reader,
  onContractRegistered = () => {},
  onUnsavedChange,
}: TriageScreenProps) {
  const [file, setFile] = useState<File>();
  // A refused file is explained only once the person asks to send it.
  const [isRefusalShown, setIsRefusalShown] = useState(false);
  // The chosen customer stays on screen only and is never sent.
  const [chosenId, setChosenId] = useState<string>();
  const { mutate, reset, data, error, isPending, submittedAt } = useMutation({
    ...triageMutationOptions(apiClient),
    onError: (failure) => {
      if (failure instanceof ApiError && failure.status === 401) {
        onUnauthorized();
      }
    },
  });

  const [hasUnsavedContract, setHasUnsavedContract] = useState(false);
  const guard = useUnsavedGuard(hasUnsavedContract);

  // Passed on in the same call: waiting for another render would let the person
  // leave before the application knows about the change.
  const reportUnsaved = useCallback(
    (hasUnsavedChanges: boolean) => {
      setHasUnsavedContract(hasUnsavedChanges);
      onUnsavedChange?.(hasUnsavedChanges);
    },
    [onUnsavedChange],
  );

  function chooseFile(chosen: File | undefined) {
    return guard.runUnlessUnsaved(() => {
      setFile(chosen);
      setIsRefusalShown(false);
      setChosenId(undefined);
      reset();
    });
  }

  const fileProblem = file ? checkFile(file) : null;
  const shownFile = fileProblem ? undefined : file;

  function send(event: FormEvent) {
    event.preventDefault();

    if (!file) {
      return;
    }

    if (fileProblem) {
      setIsRefusalShown(true);
    } else {
      guard.runUnlessUnsaved(() => {
        setChosenId(undefined);
        mutate(file);
      });
    }
  }

  const registration =
    canRegisterContracts && reader
      ? {
          apiClient,
          reader,
          onUnauthorized,
          onContractRegistered,
          onUnsavedChange: reportUnsaved,
        }
      : undefined;

  const failure =
    (isRefusalShown && fileProblem) ||
    (error ? getFailureMessage(error) : null);

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10">
      <h1 className="text-2xl font-semibold">Triagem de documentos</h1>

      <div className="mt-6 grid items-start gap-8 lg:grid-cols-2">
        <div className="min-w-0">
          <form className="flex flex-col items-start gap-3" onSubmit={send}>
            <TriageFilePicker
              // Another file must not start a second request meanwhile.
              disabled={isPending}
              file={file}
              isAccepted={Boolean(shownFile)}
              onChoose={chooseFile}
            />
            <button
              className="bg-foreground text-background rounded-md px-4 py-2 font-medium disabled:opacity-50"
              disabled={!file || isPending}
              type="submit"
            >
              Enviar para triagem
            </button>
          </form>

          <p className="mt-4" role="status">
            {isPending
              ? "Analisando o documento. Isso pode levar cerca de um minuto."
              : null}
          </p>

          {failure ? (
            <p className="mt-4 text-red-800" role="alert">
              {failure}
            </p>
          ) : null}

          {data ? (
            <TriageProposal
              chosenId={chosenId}
              // A new result starts a new contract form.
              key={submittedAt}
              onChoose={setChosenId}
              registration={registration}
              result={data}
            />
          ) : null}
        </div>
        {shownFile ? <TriageDocument file={shownFile} /> : null}
      </div>

      {guard.isAsking ? (
        <DiscardChangesDialog onDiscard={guard.discard} onKeep={guard.keep} />
      ) : null}
    </main>
  );
}
