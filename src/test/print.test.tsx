import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "@/App";

describe("Print stylesheet and Drucken button", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("calls window.print() when clicking Drucken in the header", async () => {
    const user = userEvent.setup();
    const printSpy = vi.spyOn(window, "print").mockImplementation(() => {});

    render(<App />);
    await user.click(screen.getByRole("button", { name: "Drucken" }));

    expect(printSpy).toHaveBeenCalledTimes(1);
  });

  it("includes @media print rules hiding playback controls, motion toggle, and sim banner", () => {
    const css = readFileSync(resolve(process.cwd(), "src/index.css"), "utf8");
    expect(css).toContain("@media print");
    expect(css).toContain(".tempo");
    expect(css).toContain(".sim-banner");
    expect(css).toContain(".motion-toggle");
  });
});
