// Change s3-12-web-csv-export: the "Exportar CSV" link shared by two screens.
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { ExportCsvLink } from "../export-csv-link";

const href = "https://api.example.com/api/v1/things/export?q=sol";

describe("ExportCsvLink", () => {
  it("is a link named 'Exportar CSV' to the given address", () => {
    render(<ExportCsvLink href={href} />);

    expect(screen.getByRole("link", { name: "Exportar CSV" })).toHaveAttribute(
      "href",
      href,
    );
  });

  it("asks the browser to save the answer as a file", () => {
    render(<ExportCsvLink href={href} />);

    expect(screen.getByRole("link", { name: "Exportar CSV" })).toHaveAttribute(
      "download",
    );
  });

  it("takes the keyboard focus with Tab", async () => {
    render(<ExportCsvLink href={href} />);

    await userEvent.setup().tab();

    expect(screen.getByRole("link", { name: "Exportar CSV" })).toHaveFocus();
  });

  it("draws a focus ring when it has the keyboard focus", () => {
    render(<ExportCsvLink href={href} />);

    expect(screen.getByRole("link", { name: "Exportar CSV" })).toHaveClass(
      "focus-visible:outline-2",
    );
  });

  it("draws that ring in white, to read on the navy header", () => {
    render(<ExportCsvLink href={href} />);

    expect(screen.getByRole("link", { name: "Exportar CSV" })).toHaveClass(
      "focus-visible:outline-white",
    );
  });
});
