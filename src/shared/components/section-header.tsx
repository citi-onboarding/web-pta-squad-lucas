import type { ReactNode } from "react";

import { LineIcon } from "./line-icon";
import type { LineIconName } from "./line-icon";

// The navy band that opens a block of data.
export function SectionHeader({
  icon,
  title,
  aside,
  titleId,
  announceAside = false,
  action,
}: {
  icon: LineIconName;
  title: string;
  aside?: string;
  titleId?: string;
  // Announces the aside as a status, for a text that changes while loading.
  announceAside?: boolean;
  // A control of the block, after the aside.
  action?: ReactNode;
}) {
  const asideText = aside ? (
    <p
      className="shrink-0 text-sm text-white/75 tabular-nums"
      role={announceAside ? "status" : undefined}
    >
      {aside}
    </p>
  ) : null;

  return (
    <div
      className={`bg-surface-institutional flex min-h-[50px] items-center justify-between gap-3 px-4 py-2 ${action ? "flex-wrap" : ""}`}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <LineIcon name={icon} />
        <h2 className="text-base font-semibold text-white" id={titleId}>
          {title}
        </h2>
      </div>
      {action ? (
        // On a narrow screen the group wraps under the title, and the control
        // goes under the aside.
        <div className="ml-auto flex flex-col items-end gap-2 sm:flex-row sm:items-center sm:gap-4">
          {asideText}
          {action}
        </div>
      ) : (
        asideText
      )}
    </div>
  );
}
