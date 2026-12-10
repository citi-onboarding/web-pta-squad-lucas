import { useId } from "react";

import type { ChosenIssue, IssueGroup } from "../types/load-report";
import { ProblemGroup } from "./problem-group";

type ProblemGroupsProps = {
  sourceFile: string;
  groups: IssueGroup[];
  onChoose: (issue: ChosenIssue) => void;
};

// "Problemas por tipo": one disclosure per problem type and outcome, in the
// order received.
export function ProblemGroups({
  sourceFile,
  groups,
  onChoose,
}: ProblemGroupsProps) {
  const titleId = useId();

  return (
    <section
      aria-labelledby={titleId}
      className="border-border-default overflow-hidden rounded-lg border"
    >
      <h3
        className="bg-surface-table-head text-brand-navy border-border-default border-b px-4 py-2.5 text-sm font-semibold"
        id={titleId}
      >
        Problemas por tipo
      </h3>
      {groups.length === 0 ? (
        <p className="text-text-secondary px-4 py-3 text-sm">
          Nenhum problema registrado
        </p>
      ) : (
        <ul className="divide-border-default divide-y">
          {groups.map((group) => (
            <li key={`${group.problemType}:${group.outcome ?? ""}`}>
              <ProblemGroup
                group={group}
                onChoose={onChoose}
                sourceFile={sourceFile}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
