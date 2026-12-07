import type { CSSProperties, ReactNode } from "react";

import type { ProposalSectionKey } from "../lib/proposal-sections";
import { proposalSection } from "../lib/proposal-sections";
import { entrance } from "./proposal-styles";

// The prototype's picture of each section, drawn in amber on the title bar.
const icons: Record<ProposalSectionKey, string> = {
  contract: "M9 3 7 21M17 3l-2 18M4 8h17M3 16h17",
  customer:
    "M4 21V5l8-3v19M12 9h8v12M7 8h2M7 12h2M7 16h2M15 13h2M15 17h2M2 21h20",
  term: "M4 6h16v15H4zM4 10h16M8 3v4M16 3v4",
  payment: "M3 7h18v12H3zM16 13h2M3 7l12-4 2 4",
};

// ".sh": the navy title bar of a section, with its picture.
export function SectionBar({
  section,
  children,
}: {
  section: ProposalSectionKey;
  children: ReactNode;
}) {
  return (
    <div className="from-proposal-navy-bar-top to-brand-navy shadow-proposal-highlight flex w-full items-center gap-2.5 bg-linear-to-b px-3.5 py-2.5 text-white">
      <svg
        aria-hidden="true"
        className="text-brand-amber shrink-0"
        fill="none"
        height="18"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.9"
        viewBox="0 0 24 24"
        width="18"
      >
        <path d={icons[section]} />
      </svg>
      {children}
    </div>
  );
}

// ".st": the title of a section.
export function SectionTitle({ section }: { section: ProposalSectionKey }) {
  return (
    <h3 className="min-w-0 flex-1 text-[14.5px] leading-[1.25] font-bold text-white">
      {proposalSection(section).title}
    </h3>
  );
}

// ".sec": the white card of a section.
export const sectionCard =
  "border-line shadow-proposal-raised rounded-proposal-frame mt-3.5 min-w-0 overflow-hidden border bg-white";

// ".sbody": the values of a section, in one column.
export const sectionBody = "flex flex-col gap-2.5 p-3";

type ProposalSectionProps = {
  section: ProposalSectionKey;
  // Its place in the entrance, after the summary.
  index: number;
  children: ReactNode;
};

export function ProposalSection({
  section,
  index,
  children,
}: ProposalSectionProps) {
  return (
    <section
      className={`${sectionCard} ${entrance}`}
      data-proposal-section={section}
      style={{ "--proposal-stagger-index": index } as CSSProperties}
    >
      <SectionBar section={section}>
        <SectionTitle section={section} />
      </SectionBar>
      <div className={sectionBody}>{children}</div>
    </section>
  );
}
