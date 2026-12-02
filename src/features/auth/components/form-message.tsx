import { useEffect, useState } from "react";

// Matches the hide transition in sign-in.css.
const hideTransitionMs = 240;

type FormMessageProps = {
  id: string;
  message: string | null;
};

// The live region stays mounted. A hidden message keeps its text only while it
// transitions out, then leaves the accessibility tree.
export function FormMessage({ id, message }: FormMessageProps) {
  const [text, setText] = useState(message);

  if (message && message !== text) {
    setText(message);
  }

  useEffect(() => {
    if (message) return;

    const timer = setTimeout(() => setText(null), hideTransitionMs);

    return () => clearTimeout(timer);
  }, [message]);

  return (
    <div className={message ? "msg on" : "msg"} id={id} role="alert">
      <div>
        {text ? (
          <p>
            <svg aria-hidden="true" viewBox="0 0 20 20">
              <circle cx="10" cy="10" r="7.5" />
              <path d="M10 6.2v4.6M10 13.6v.2" />
            </svg>
            <span>{text}</span>
          </p>
        ) : null}
      </div>
    </div>
  );
}
