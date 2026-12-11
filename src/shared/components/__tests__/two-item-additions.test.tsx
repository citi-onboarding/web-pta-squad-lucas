import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { MetricGroup } from "../metric-group";
import { MetricGroupSkeleton } from "../metric-group-skeleton";
import { SectionHeader } from "../section-header";

const two = [
  { label: "Cost", value: "US$ 0,01", detail: "A long note about the cost" },
  { label: "Completed", value: "2 de 8", detail: "Of the rows below" },
];

const withIcons = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    label: `Indicator ${index + 1}`,
    icon: "calendar" as const,
    value: String(index),
    detail: `Note ${index + 1}`,
  }));

const renderGroup = (metrics: Parameters<typeof MetricGroup>[0]["metrics"]) =>
  render(<MetricGroup metrics={metrics} />).container.querySelector("dl")!;

describe("MetricGroup with two indicators", () => {
  it("exposes each indicator as a term and its descriptions", () => {
    const group = renderGroup(two);

    expect(
      within(group)
        .getAllByRole("term")
        .map((term) => term.textContent),
    ).toEqual(["Cost", "Completed"]);
    expect(
      within(group)
        .getAllByRole("definition")
        .map((definition) => definition.textContent),
    ).toEqual([
      "US$ 0,01",
      "A long note about the cost",
      "2 de 8",
      "Of the rows below",
    ]);
  });

  it("draws no icon when an indicator gives none", () => {
    expect(renderGroup(two).querySelector("svg")).toBeNull();
  });

  it("does not clamp the notes", () => {
    renderGroup(two);

    expect(
      screen.getByText("A long note about the cost").className,
    ).not.toMatch(/line-clamp/);
  });

  it("uses its own wrapping layout, not the three-column one", () => {
    const { className } = renderGroup(two);

    expect(className).toMatch(/\bflex-wrap\b/);
    expect(className).not.toMatch(/grid-cols-3/);
  });
});

// Guards: these describe the layouts that exist today and must not change.
describe("MetricGroup layouts that stay unchanged", () => {
  it.each([
    { count: 3, classes: ["sm:grid-cols-3", "sm:divide-x"] },
    {
      count: 4,
      classes: ["sm:grid-cols-2", "lg:grid-cols-4", "lg:divide-x"],
    },
  ])("keeps the $count-item layout", ({ count, classes }) => {
    const group = renderGroup(withIcons(count));

    for (const name of classes) expect(group).toHaveClass(name);
    expect(group).not.toHaveClass("flex-wrap");
    expect(group.querySelectorAll("svg")).toHaveLength(count);
    expect(screen.getByText("Note 1")).toHaveClass("line-clamp-2");
  });
});

describe("MetricGroupSkeleton", () => {
  const cells = (element: React.ReactElement) =>
    render(element).container.firstElementChild!.children.length;

  it("draws two placeholder cells when asked for two", () => {
    expect(cells(<MetricGroupSkeleton className="" items={2} />)).toBe(2);
  });

  it("still draws three cells by default", () => {
    expect(cells(<MetricGroupSkeleton className="" />)).toBe(3);
  });

  it("draws four cells in the four-item layout when asked for four", () => {
    const { container } = render(
      <MetricGroupSkeleton className="" items={4} />,
    );
    const group = container.firstElementChild!;

    expect(group.children).toHaveLength(4);
    for (const name of ["sm:grid-cols-2", "lg:grid-cols-4", "lg:divide-x"])
      expect(group).toHaveClass(name);
    expect(group).not.toHaveClass("sm:grid-cols-3");
  });
});

describe("SectionHeader aside", () => {
  it("is announced as a status when asked", () => {
    render(
      <SectionHeader
        announceAside
        aside="Loading…"
        icon="clock"
        title="History"
      />,
    );

    expect(screen.getByRole("status")).toHaveTextContent("Loading…");
  });

  it("stays plain text otherwise", () => {
    render(<SectionHeader aside="12 rows" icon="clock" title="History" />);

    expect(screen.getByText("12 rows")).toBeInTheDocument();
    expect(screen.queryByRole("status")).toBeNull();
  });
});
