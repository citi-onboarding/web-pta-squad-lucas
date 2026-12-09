import { CrossIcon } from "./proposal-icons";
import { errorNote } from "./proposal-styles";

// ".eb": the message of one field; the field refers to it as part of its
// description.
export function FieldErrorText({
  id,
  message,
}: {
  id: string;
  message: string | undefined;
}) {
  return message ? (
    <p className={errorNote} id={id}>
      <CrossIcon className="mt-px" />
      <span className="min-w-0">{message}</span>
    </p>
  ) : null;
}
