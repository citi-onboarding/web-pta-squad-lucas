import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentType } from "react";
import { expect, it } from "vitest";

const modules = import.meta.glob<{
  MetricGroup: ComponentType<{
    metrics: { label: string; icon: "calendar"; value: string }[];
  }>;
}>("../metric-group.tsx");

it("shows plain indicators without hover controls or tab stops", async () => {
  const load = modules["../metric-group.tsx"];
  expect(load, "shared plain indicators exist").toBeDefined();
  if (!load) return;
  const { MetricGroup } = await load();
  const user = userEvent.setup();

  render(
    <>
      <button>Before</button>
      <MetricGroup
        metrics={[{ label: "Week", icon: "calendar", value: "42" }]}
      />
      <button>After</button>
    </>,
  );

  expect(screen.getByText("Week").closest("div")?.className).not.toMatch(
    /hover:/,
  );
  await user.tab();
  expect(screen.getByRole("button", { name: "Before" })).toHaveFocus();
  await user.tab();
  expect(screen.getByRole("button", { name: "After" })).toHaveFocus();
});
