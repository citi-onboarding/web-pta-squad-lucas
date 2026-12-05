import type { ReactNode } from "react";

type LabeledValueProps = {
  label: string;
  children: ReactNode;
  className?: string;
  labelClassName?: string;
  valueClassName?: string;
};

// One pair of a description list.
export function LabeledValue({
  label,
  children,
  className = "",
  labelClassName = "text-muted",
  valueClassName = "",
}: LabeledValueProps) {
  return (
    <div className={className}>
      <dt className={`text-[13px] ${labelClassName}`}>{label}</dt>
      <dd className={`mt-1 font-semibold break-words ${valueClassName}`}>
        {children}
      </dd>
    </div>
  );
}
