// Change s3-12-web-csv-export: the "Exportar Excel" link shared by two screens.
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { ExportLink } from "../export-link";

const href = "https://api.example.com/api/v1/things/export?q=sol";

describe("ExportLink", () => {
  it("is a link named 'Exportar Excel' to the given address", () => {
    render(<ExportLink href={href} />);

    expect(
      screen.getByRole("link", { name: "Exportar Excel" }),
    ).toHaveAttribute("href", href);
  });

  it("names the Excel file, not a CSV one", () => {
    render(<ExportLink href={href} />);

    expect(screen.queryByRole("link", { name: /CSV/i })).toBeNull();
    expect(screen.getByRole("link")).toHaveTextContent("Exportar Excel");
  });

  it("asks the browser to save the answer as a file", () => {
    render(<ExportLink href={href} />);

    expect(
      screen.getByRole("link", { name: "Exportar Excel" }),
    ).toHaveAttribute("download");
  });

  it("takes the keyboard focus with Tab", async () => {
    render(<ExportLink href={href} />);

    await userEvent.setup().tab();

    expect(screen.getByRole("link", { name: "Exportar Excel" })).toHaveFocus();
  });

  it("draws a focus ring when it has the keyboard focus", () => {
    render(<ExportLink href={href} />);

    expect(screen.getByRole("link", { name: "Exportar Excel" })).toHaveClass(
      "focus-visible:outline-2",
    );
  });

  it("draws that ring in white, to read on the navy header", () => {
    render(<ExportLink href={href} />);

    expect(screen.getByRole("link", { name: "Exportar Excel" })).toHaveClass(
      "focus-visible:outline-white",
    );
  });
});
