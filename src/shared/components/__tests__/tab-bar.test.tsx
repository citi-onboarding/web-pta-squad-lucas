import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import type { ComponentType } from "react";
import { expect, it } from "vitest";

const tabs = [
  { id: "first", label: "First" },
  { id: "second", label: "Second" },
  { id: "unavailable", label: "Unavailable", disabled: true },
];

const modules = import.meta.glob<{
  TabBar: ComponentType<{
    label: string;
    tabs: typeof tabs;
    value: string;
    onChange: (id: string) => void;
    idPrefix: string;
  }>;
}>("../tab-bar.tsx");

it("keeps one tab in the tab order and selects only available panels with the keyboard", async () => {
  const load = modules["../tab-bar.tsx"];
  expect(load, "shared section tabs exist").toBeDefined();
  if (!load) return;
  const { TabBar } = await load();

  function Sections() {
    const [value, setValue] = useState("first");

    return (
      <>
        <TabBar
          label="Sections"
          tabs={tabs}
          value={value}
          onChange={setValue}
          idPrefix="test"
        />
        <div
          role="tabpanel"
          id={`test-panel-${value}`}
          aria-labelledby={`test-tab-${value}`}
        >
          {value}
        </div>
      </>
    );
  }

  const user = userEvent.setup();
  render(<Sections />);
  const list = screen.getByRole("tablist", { name: "Sections" });
  const first = within(list).getByRole("tab", { name: "First" });
  const second = within(list).getByRole("tab", { name: "Second" });
  const unavailable = within(list).getByRole("tab", { name: "Unavailable" });

  expect(first).toHaveAttribute("tabindex", "0");
  expect(second).toHaveAttribute("tabindex", "-1");
  expect(unavailable).toBeDisabled();

  await user.tab();
  expect(first).toHaveFocus();

  for (const [key, next] of [
    ["ArrowLeft", second],
    ["ArrowRight", first],
    ["End", second],
    ["Home", first],
  ] as const) {
    await user.keyboard(`{${key}}`);
    expect(next).toHaveFocus();
    expect(next).toHaveAttribute("aria-selected", "true");
    expect(next).toHaveAttribute(
      "aria-controls",
      screen.getByRole("tabpanel").id,
    );
  }

  await user.click(unavailable);
  expect(first).toHaveAttribute("aria-selected", "true");
});
