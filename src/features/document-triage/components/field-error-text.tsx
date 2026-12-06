import { errorBox } from "./proposal-styles";

// The message of one field; the field refers to it as part of its description.
export function FieldErrorText({
  id,
  message,
}: {
  id: string;
  message: string | undefined;
}) {
  return message ? (
    <p className={`${errorBox} mt-1 text-sm`} id={id}>
      {message}
    </p>
  ) : null;
}
