import type { ReactNode } from "react";

type LabeledValueProps = {
  label: string;
  children: ReactNode;
  valueClassName?: string;
};

// One pair of a description list.
export function LabeledValue({
  label,
  children,
  valueClassName = "",
}: LabeledValueProps) {
  return (
    <div>
      <dt className="text-sm">{label}</dt>
      <dd className={`font-medium break-words ${valueClassName}`}>
        {children}
      </dd>
    </div>
  );
}
