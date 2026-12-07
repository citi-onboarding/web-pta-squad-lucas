import { useId } from "react";
import type { ReactNode } from "react";

import { notesDescription } from "../lib/field-notes";
import { FieldErrorText } from "./field-error-text";
import { fieldLabel, hintText } from "./proposal-styles";

type ControlProps = {
  id: string;
  "aria-describedby": string;
  "aria-invalid": true | undefined;
};

type FormFieldProps = {
  label: string;
  hint?: string | undefined;
  // Given the id that the description refers to.
  notes: (id: string) => ReactNode;
  error: string | undefined;
  // A checkbox stands before its label.
  isCheckbox?: boolean;
  children: (control: ControlProps) => ReactNode;
};

// A visible label that names the control; its hint, document texts, warnings,
// and error are the control's description.
export function FormField({
  label,
  hint,
  notes,
  error,
  isCheckbox = false,
  children,
}: FormFieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const notesId = `${id}-notes`;
  const errorId = `${id}-error`;
  const control = children({
    id,
    "aria-describedby": [
      hint && hintId,
      notesDescription(notesId),
      error && errorId,
    ]
      .filter(Boolean)
      .join(" "),
    "aria-invalid": error ? true : undefined,
  });
  const labelElement = (
    <label className={`${fieldLabel} mb-1.5`} htmlFor={id}>
      {label}
    </label>
  );

  return (
    <div className="min-w-0">
      {isCheckbox ? (
        // As wide as its text, so that it moves under the marks rather than
        // breaking beside them.
        <div className="flex w-max max-w-full items-start gap-2.5">
          {control}
          {labelElement}
        </div>
      ) : (
        <>
          {labelElement}
          {hint ? (
            <p className={hintText} id={hintId}>
              {hint}
            </p>
          ) : null}
          {control}
        </>
      )}
      {/* The prototype shows the error right under the control. */}
      <FieldErrorText id={errorId} message={error} />
      {notes(notesId)}
    </div>
  );
}
