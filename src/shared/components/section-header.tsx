import { LineIcon } from "./line-icon";
import type { LineIconName } from "./line-icon";

// The navy band that opens a block of data.
export function SectionHeader({
  icon,
  title,
  aside,
  titleId,
  announceAside = false,
}: {
  icon: LineIconName;
  title: string;
  aside?: string;
  titleId?: string;
  // Announces the aside as a status, for a text that changes while loading.
  announceAside?: boolean;
}) {
  return (
    <div className="bg-surface-institutional flex min-h-[50px] items-center justify-between gap-3 px-4 py-2">
      <div className="flex min-w-0 items-center gap-2.5">
        <LineIcon name={icon} />
        <h2 className="text-base font-semibold text-white" id={titleId}>
          {title}
        </h2>
      </div>
      {aside ? (
        <p
          className="shrink-0 text-sm text-white/75 tabular-nums"
          role={announceAside ? "status" : undefined}
        >
          {aside}
        </p>
      ) : null}
    </div>
  );
}
