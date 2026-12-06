import { useId } from "react";
import type { ReactNode } from "react";

import { FieldErrorText } from "./field-error-text";

type ControlProps = {
  id: string;
  "aria-describedby": string;
  "aria-invalid": true | undefined;
};

type FormFieldProps = {
  label: string;
  hint?: string | undefined;
  notes: ReactNode;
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
    "aria-describedby": [hint && hintId, notesId, error && errorId]
      .filter(Boolean)
      .join(" "),
    "aria-invalid": error ? true : undefined,
  });
  const labelElement = (
    <label className="font-semibold" htmlFor={id}>
      {label}
    </label>
  );

  return (
    <div className="min-w-0">
      {isCheckbox ? (
        <div className="flex items-start gap-2">
          {control}
          {labelElement}
        </div>
      ) : (
        <>
          {labelElement}
          {hint ? (
            <p className="text-ink-soft text-sm" id={hintId}>
              {hint}
            </p>
          ) : null}
          {control}
        </>
      )}
      <div id={notesId}>{notes}</div>
      <FieldErrorText id={errorId} message={error} />
    </div>
  );
}
