import type { CSSProperties, ReactNode } from "react";

import type { ProposalSectionKey } from "../lib/proposal-sections";
import { proposalSection } from "../lib/proposal-sections";
import {
  cardTitle,
  entrance,
  proposalCard,
  sectionHeader,
} from "./proposal-styles";

// The picture of a section: the contract's four, and the lines and items of an
// order draft.
export type SectionPicture = ProposalSectionKey | "lines" | "items";

// The prototype's picture of each section, drawn on the title bar.
const icons: Record<SectionPicture, string> = {
  contract: "M9 3 7 21M17 3l-2 18M4 8h17M3 16h17",
  customer:
    "M4 21V5l8-3v19M12 9h8v12M7 8h2M7 12h2M7 16h2M15 13h2M15 17h2M2 21h20",
  term: "M4 6h16v15H4zM4 10h16M8 3v4M16 3v4",
  payment: "M3 7h18v12H3zM16 13h2M3 7l12-4 2 4",
  lines: "M4 6h16M4 12h16M4 18h10",
  items: "M12 3 4 7.5v9L12 21l8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9",
};

// ".sh": the flat title bar of a section, with its picture.
export function SectionBar({
  section,
  children,
}: {
  section: SectionPicture;
  children: ReactNode;
}) {
  return (
    <div className={sectionHeader}>
      <svg
        aria-hidden="true"
        className="text-proposal-bar-icon shrink-0"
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

// ".sbody": the values of a section, in one column.
export const sectionBody = "flex flex-col gap-2.5 p-3";

type CardSectionProps = {
  picture: SectionPicture;
  title: string;
  // Names what the section holds, such as its list.
  titleId?: string;
  // Marks a section of the contract proposal.
  dataSection?: ProposalSectionKey;
  // Its place in the entrance, after the summary.
  index: number;
  children: ReactNode;
};

// A section card: the navy title bar, then its values.
export function CardSection({
  picture,
  title,
  titleId,
  dataSection,
  index,
  children,
}: CardSectionProps) {
  return (
    <section
      className={`${proposalCard} ${entrance}`}
      data-proposal-section={dataSection}
      style={{ "--proposal-stagger-index": index } as CSSProperties}
    >
      <SectionBar section={picture}>
        <h3 className={cardTitle} id={titleId}>
          {title}
        </h3>
      </SectionBar>
      <div className={sectionBody}>{children}</div>
    </section>
  );
}

type ProposalSectionProps = {
  section: ProposalSectionKey;
  // Its place in the entrance, after the summary.
  index: number;
  children: ReactNode;
};

// A section of the contract proposal.
export function ProposalSection({
  section,
  index,
  children,
}: ProposalSectionProps) {
  return (
    <CardSection
      dataSection={section}
      index={index}
      picture={section}
      title={proposalSection(section).title}
    >
      {children}
    </CardSection>
  );
}
