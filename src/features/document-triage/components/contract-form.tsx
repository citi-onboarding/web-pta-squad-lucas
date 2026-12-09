import { useMutation } from "@tanstack/react-query";
import { useEffect, useId, useRef, useState } from "react";
import type { FormEvent, KeyboardEvent, ReactNode } from "react";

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
import {
  calendarToday,
  contractTimeline,
  noticeStatus,
} from "../lib/contract-timeline";
import {
  changedValues,
  needsAttention,
  valueState,
} from "../lib/proposal-marks";
import { proposalFieldLabels } from "../lib/proposal-texts";
import type { ProposalField } from "../lib/proposal-texts";
import { registrationFailure } from "../lib/registration-failure";
import type { RegistrationFailure } from "../lib/registration-failure";
import { registerContractMutationOptions } from "../queries/register-contract-mutation";
import type { ContractProposal } from "../types/contract-proposal";
import type { CustomerReader } from "../types/customer-search";
import { ContractConfirmation } from "./contract-confirmation";
import { ContractCustomerChoice } from "./contract-customer-choice";
import { ContractTimelineView } from "./contract-timeline-view";
import { FormField } from "./form-field";
import { ProposalFieldNotes } from "./proposal-field-notes";
import { ProposalSection } from "./proposal-section";
import { CheckIcon } from "./proposal-icons";
import {
  attentionBox,
  besideSaveBar,
  bigInput,
  capsLabel,
  errorBox,
  focusRing,
  keyDay,
  saveButton,
  textInput,
  valueCard,
} from "./proposal-styles";
import { ProposalValueMarks } from "./proposal-value-marks";

// What the application gives the screen so that a manager can register.
export type ContractRegistration = {
  apiClient: ApiClient;
  reader: CustomerReader;
  // Lets the application check the session again after a refusal.
  onUnauthorized: () => void;
  // The contract is, or may be, stored: lists that hold it are out of date.
  onContractRegistered: () => void;
  // The contracts list may be out of date, but nothing says this contract is
  // stored (a 409, or a save that got no answer).
  onContractsMayHaveChanged: () => void;
  // Whether the form holds changes that would be lost.
  onUnsavedChange: (hasUnsavedChanges: boolean) => void;
};

type TextFieldName = "number" | "startDate" | "endDate" | "noticeDays";

type ContractFormProps = ContractRegistration & {
  proposal: ContractProposal;
  // What stands above the form and the confirmation, made from the values
  // being typed and the fields that differ from the proposal.
  summary: (values: ContractFormValues, changed: ContractField[]) => ReactNode;
  warnings: ReactNode;
};

type GeneralMessage = Pick<RegistrationFailure, "message" | "tone">;

export function ContractForm({
  proposal,
  apiClient,
  reader,
  onUnauthorized,
  onContractRegistered,
  onContractsMayHaveChanged,
  onUnsavedChange,
  summary,
  warnings,
}: ContractFormProps) {
  const [initial] = useState(() => formValuesFromProposal(proposal.proposed));
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<FieldError[]>([]);
  const [generalMessage, setGeneralMessage] = useState<GeneralMessage>();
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
        setGeneralMessage({ message: failure.message, tone: failure.tone });
      }

      if (failure.checksSession) {
        onUnauthorized();
      }

      if (failure.mayBeSaved) {
        onContractRegistered();
      } else if (failure.refreshesList) {
        onContractsMayHaveChanged();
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

  const changed = changedValues(initial, values);

  if (data) {
    return (
      <>
        {summary(values, changed)}
        {warnings}
        <ContractConfirmation contract={data} />
      </>
    );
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

  const notesOf = (field: ProposalField) => (id: string) => (
    <ProposalFieldNotes field={field} id={id} proposal={proposal} />
  );

  // A value on its card, with its marks and the state of its surface.
  function card(field: ProposalField, content: ReactNode) {
    const isContractField = field !== "noticeDeadline";
    const isChanged = isContractField && changed.includes(field);
    const attention = needsAttention(field, proposal);
    const state = valueState({
      error: isContractField && Boolean(errorOf(field)),
      changed: isChanged,
      attention,
    });

    return (
      <div className={valueCard[state]} data-state={state}>
        <ProposalValueMarks changed={isChanged} />
        {content}
      </div>
    );
  }

  function textField(
    name: TextFieldName,
    extra: { hint?: string; inputMode?: "numeric"; className?: string } = {},
  ) {
    return card(
      name,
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
            className={`${textInput} ${extra.className ?? ""}`}
            inputMode={extra.inputMode}
            name={name}
            onChange={(event) => change(name, event.target.value)}
            readOnly={isPending}
            type="text"
            value={values[name]}
          />
        )}
      </FormField>,
    );
  }

  function checkboxField(name: "autoRenew" | "hasAmendment") {
    return card(
      name,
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
            className={`accent-brand-navy mt-px size-[18px] shrink-0 ${besideSaveBar} ${focusRing}`}
            name={name}
            onChange={(event) => change(name, event.target.checked)}
            type="checkbox"
          />
        )}
      </FormField>,
    );
  }

  const isDeadlineProposed =
    values.endDate === initial.endDate &&
    values.noticeDays === initial.noticeDays;
  const { noticeDeadline } = proposal.proposed;

  return (
    <>
      {summary(values, changed)}
      {warnings}
      <form
        className="min-w-0"
        noValidate
        onKeyDown={preventImplicitSubmit}
        onSubmit={save}
        ref={formRef}
      >
        <ProposalSection index={3} section="contract">
          {textField("number", { className: bigInput })}
        </ProposalSection>
        <ContractCustomerChoice
          apiClient={apiClient}
          attention={needsAttention("customer", proposal)}
          changed={changed.includes("customer")}
          chosen={values.customer}
          error={errorOf("customer")}
          onChoose={(customer) => change("customer", customer)}
          onUnauthorized={onUnauthorized}
          proposal={proposal}
          readOnly={isPending}
          reader={reader}
          searchRef={searchRef}
          staggerIndex={4}
        />
        <ProposalSection index={5} section="term">
          <ContractTimelineView
            status={noticeStatus(proposal.proposed, calendarToday(new Date()))}
            timeline={contractTimeline(proposal.proposed, values)}
          />
          {textField("startDate", {
            hint: "dd/mm/aaaa",
            inputMode: "numeric",
            className: bigInput,
          })}
          {textField("endDate", {
            hint: "dd/mm/aaaa",
            inputMode: "numeric",
            className: bigInput,
          })}
          {textField("noticeDays", {
            inputMode: "numeric",
            className: "tabular-nums",
          })}
          {card(
            "noticeDeadline",
            <DeadlineValue
              day={
                isDeadlineProposed && noticeDeadline
                  ? formatCalendarDay(noticeDeadline)
                  : null
              }
              notes={notesOf("noticeDeadline")}
            />,
          )}
          {checkboxField("autoRenew")}
          {checkboxField("hasAmendment")}
        </ProposalSection>
        <ProposalSection index={6} section="payment">
          {card(
            "paymentTerms",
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
                  onChange={(event) =>
                    change("paymentTerms", event.target.value)
                  }
                  readOnly={isPending}
                  rows={3}
                  value={values.paymentTerms}
                />
              )}
            </FormField>,
          )}
          {card(
            "minVolumeCents",
            <FormField
              error={errorOf("minVolumeCents")}
              label={`${proposalFieldLabels.minVolumeCents} (R$)`}
              notes={notesOf("minVolumeCents")}
            >
              {(control) => (
                <input
                  {...control}
                  autoComplete="off"
                  className={`${textInput} ${bigInput}`}
                  inputMode="decimal"
                  name="minVolumeCents"
                  onChange={(event) => change("minVolume", event.target.value)}
                  readOnly={isPending}
                  type="text"
                  value={values.minVolume}
                />
              )}
            </FormField>,
          )}
        </ProposalSection>

        {generalMessage ? (
          <p
            className={`${generalMessage.tone === "attention" ? attentionBox : errorBox} mt-3.5 text-sm font-medium`}
            data-tone={generalMessage.tone}
            role="alert"
          >
            {generalMessage.message}
          </p>
        ) : null}
        <p
          className="text-ink-soft mt-3.5 text-right text-sm empty:mt-0"
          role="status"
        >
          {isPending ? "Salvando o contrato…" : null}
        </p>
        {/* ".sbar": stays at the bottom of the window while the form is on
            screen, at the right, over the values. */}
        <div className="pointer-events-none sticky bottom-3 z-5 mt-1 flex justify-end">
          {/* Stays focusable while saving; a second activation is ignored. */}
          <button
            aria-disabled={isPending || undefined}
            className={saveButton}
            type="submit"
          >
            {isPending ? (
              <span
                aria-hidden="true"
                className="border-proposal-on-amber motion-safe:animate-proposal-spin size-4 shrink-0 rounded-full border-2 border-t-transparent"
              />
            ) : (
              <CheckIcon />
            )}
            Salvar contrato
          </button>
        </div>
      </form>
    </>
  );
}

// The deadline is calculated, so it is shown, not typed.
function DeadlineValue({
  day,
  notes,
}: {
  // Null once the end or the notice days changed.
  day: string | null;
  notes: (id: string) => ReactNode;
}) {
  const notesId = useId();

  return (
    <div className="min-w-0">
      <dl>
        <dt className={`${capsLabel} mb-1.5`}>
          {proposalFieldLabels.noticeDeadline}
        </dt>
        <dd className={keyDay}>{day ?? "Calculada ao salvar."}</dd>
      </dl>
      {notes(notesId)}
    </div>
  );
}
