import { useMutation } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import type { FormEvent, KeyboardEvent } from "react";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { formatCalendarDay } from "@/shared/lib/calendar-day";

import {
  buildRegistrationBody,
  checkContractForm,
  formValuesFromProposal,
  hasFormChanged,
} from "../lib/contract-form";
import type {
  ContractField,
  ContractFormValues,
  FieldError,
} from "../lib/contract-form";
import { proposalFieldLabels } from "../lib/proposal-texts";
import type { ProposalField } from "../lib/proposal-texts";
import { registrationFailure } from "../lib/registration-failure";
import { registerContractMutationOptions } from "../queries/register-contract-mutation";
import type { ContractProposal } from "../types/contract-proposal";
import type { CustomerReader } from "../types/customer-search";
import { ContractConfirmation } from "./contract-confirmation";
import { ContractCustomerChoice } from "./contract-customer-choice";
import { FormField } from "./form-field";
import { ProposalFieldNotes } from "./proposal-field-notes";
import {
  errorBox,
  focusRing,
  primaryButton,
  textInput,
} from "./proposal-styles";

// What the application gives the screen so that a manager can register.
export type ContractRegistration = {
  apiClient: ApiClient;
  reader: CustomerReader;
  // Lets the application check the session again after a refusal.
  onUnauthorized: () => void;
  // The contract is, or may be, stored: lists that hold it are out of date.
  onContractRegistered: () => void;
  // Whether the form holds changes that would be lost.
  onUnsavedChange: (hasUnsavedChanges: boolean) => void;
};

type TextFieldName = "number" | "startDate" | "endDate" | "noticeDays";

export function ContractForm({
  proposal,
  apiClient,
  reader,
  onUnauthorized,
  onContractRegistered,
  onUnsavedChange,
}: ContractRegistration & { proposal: ContractProposal }) {
  const [initial] = useState(() => formValuesFromProposal(proposal.proposed));
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<FieldError[]>([]);
  const [generalMessage, setGeneralMessage] = useState<string>();
  // A new object per request, so that the same field can be focused again.
  const [focusRequest, setFocusRequest] = useState<{ field: ContractField }>();
  const formRef = useRef<HTMLFormElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const { mutate, data, isPending } = useMutation({
    ...registerContractMutationOptions(apiClient),
    onSuccess: () => onContractRegistered(),
    onError: (error) => {
      const failure = registrationFailure(error);
      const [first] = failure.fields;

      if (first) {
        setErrors(
          failure.fields.map((field) => ({ field, message: failure.message })),
        );
        setFocusRequest({ field: first });
      } else {
        setGeneralMessage(failure.message);
      }

      if (failure.checksSession) {
        onUnauthorized();
      }

      if (failure.mayBeSaved) {
        onContractRegistered();
      }
    },
  });

  const hasUnsavedChanges = !data && hasFormChanged(initial, values);

  useEffect(() => {
    onUnsavedChange(hasUnsavedChanges);

    // A form that leaves the screen has nothing left to lose.
    return () => onUnsavedChange(false);
  }, [hasUnsavedChanges, onUnsavedChange]);

  // Runs after the messages are rendered, so they are read with the field.
  useEffect(() => {
    if (!focusRequest) {
      return;
    }

    const { field } = focusRequest;
    const target =
      field === "customer"
        ? // The chosen customer's radio, or the search when none is chosen.
          (formRef.current?.querySelector<HTMLElement>(
            'input[type="radio"]:checked',
          ) ?? searchRef.current)
        : formRef.current?.querySelector<HTMLElement>(`[name="${field}"]`);

    target?.focus();
  }, [focusRequest]);

  if (data) {
    return <ContractConfirmation contract={data} />;
  }

  function change<Key extends keyof ContractFormValues>(
    key: Key,
    value: ContractFormValues[Key],
  ) {
    // The values do not change while they are being saved.
    if (isPending) {
      return;
    }

    const field: ContractField = key === "minVolume" ? "minVolumeCents" : key;
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => current.filter((error) => error.field !== field));
    // Reported within the person's own action, so that it is in force before
    // their next one. The effect above covers saving and leaving the screen.
    onUnsavedChange(hasFormChanged(initial, { ...values, [key]: value }));
  }

  function save(event: FormEvent) {
    event.preventDefault();

    if (isPending) {
      return;
    }

    const found = checkContractForm(values);
    setGeneralMessage(undefined);
    setErrors(found);

    if (found[0]) {
      setFocusRequest({ field: found[0].field });
    } else {
      mutate(buildRegistrationBody(values));
    }
  }

  // Only "Salvar contrato" saves, so Enter in a field does not submit.
  function preventImplicitSubmit(event: KeyboardEvent) {
    if (event.key === "Enter" && event.target instanceof HTMLInputElement) {
      event.preventDefault();
    }
  }

  const errorOf = (field: ContractField) =>
    errors.find((error) => error.field === field)?.message;

  const notesOf = (field: ProposalField) => (
    <ProposalFieldNotes field={field} proposal={proposal} />
  );

  function textField(
    name: TextFieldName,
    extra: { hint?: string; inputMode?: "numeric" } = {},
  ) {
    return (
      <FormField
        error={errorOf(name)}
        hint={extra.hint}
        label={proposalFieldLabels[name]}
        notes={notesOf(name)}
      >
        {(control) => (
          <input
            {...control}
            autoComplete="off"
            className={textInput}
            inputMode={extra.inputMode}
            name={name}
            onChange={(event) => change(name, event.target.value)}
            readOnly={isPending}
            type="text"
            value={values[name]}
          />
        )}
      </FormField>
    );
  }

  function checkboxField(name: "autoRenew" | "hasAmendment") {
    return (
      <FormField
        error={errorOf(name)}
        isCheckbox
        label={proposalFieldLabels[name]}
        notes={notesOf(name)}
      >
        {(control) => (
          <input
            {...control}
            checked={values[name]}
            className={`mt-1 ${focusRing}`}
            name={name}
            onChange={(event) => change(name, event.target.checked)}
            type="checkbox"
          />
        )}
      </FormField>
    );
  }

  const isDeadlineProposed =
    values.endDate === initial.endDate &&
    values.noticeDays === initial.noticeDays;
  const { noticeDeadline } = proposal.proposed;

  return (
    <form
      className="mt-4 flex flex-col gap-4"
      noValidate
      onKeyDown={preventImplicitSubmit}
      onSubmit={save}
      ref={formRef}
    >
      {textField("number")}
      <ContractCustomerChoice
        apiClient={apiClient}
        chosen={values.customer}
        error={errorOf("customer")}
        onChoose={(customer) => change("customer", customer)}
        onUnauthorized={onUnauthorized}
        proposal={proposal}
        readOnly={isPending}
        reader={reader}
        searchRef={searchRef}
      />
      {textField("startDate", { hint: "dd/mm/aaaa", inputMode: "numeric" })}
      {textField("endDate", { hint: "dd/mm/aaaa", inputMode: "numeric" })}
      {textField("noticeDays", { inputMode: "numeric" })}
      <div>
        <dl>
          <dt className="font-semibold">
            {proposalFieldLabels.noticeDeadline}
          </dt>
          <dd>
            {isDeadlineProposed && noticeDeadline
              ? formatCalendarDay(noticeDeadline)
              : "Calculada ao salvar."}
          </dd>
        </dl>
        {notesOf("noticeDeadline")}
      </div>
      {checkboxField("autoRenew")}
      {checkboxField("hasAmendment")}
      <FormField
        error={errorOf("paymentTerms")}
        label={proposalFieldLabels.paymentTerms}
        notes={notesOf("paymentTerms")}
      >
        {(control) => (
          <textarea
            {...control}
            className={textInput}
            name="paymentTerms"
            onChange={(event) => change("paymentTerms", event.target.value)}
            readOnly={isPending}
            rows={3}
            value={values.paymentTerms}
          />
        )}
      </FormField>
      <FormField
        error={errorOf("minVolumeCents")}
        label={`${proposalFieldLabels.minVolumeCents} (R$)`}
        notes={notesOf("minVolumeCents")}
      >
        {(control) => (
          <input
            {...control}
            autoComplete="off"
            className={textInput}
            inputMode="decimal"
            name="minVolumeCents"
            onChange={(event) => change("minVolume", event.target.value)}
            readOnly={isPending}
            type="text"
            value={values.minVolume}
          />
        )}
      </FormField>

      {generalMessage ? (
        <p className={errorBox} role="alert">
          {generalMessage}
        </p>
      ) : null}
      <p role="status">{isPending ? "Salvando o contrato…" : null}</p>
      {/* Stays focusable while saving; a second activation is ignored. */}
      <button
        aria-disabled={isPending || undefined}
        className={`${primaryButton} self-start aria-disabled:opacity-50`}
        type="submit"
      >
        Salvar contrato
      </button>
    </form>
  );
}
