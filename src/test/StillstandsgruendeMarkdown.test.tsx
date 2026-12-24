import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Stillstandsgruende } from "@/components/Stillstandsgruende";
import { buildStillstandMarkdown } from "@/lib/stillstandMarkdown";
import type { StillstandSumme } from "@/lib/types";

const rows: StillstandSumme[] = [
  { reason: "Formatwechsel", durationMin: 30, count: 2 },
  { reason: "Materialmangel", durationMin: 10, count: 1 },
];

function mockClipboard(impl: () => Promise<void>) {
  const writeText = vi.fn(impl);
  Object.defineProperty(navigator, "clipboard", {
    value: { writeText },
    configurable: true,
  });
  return writeText;
}

afterEach(() => {
  vi.useRealTimers();
});

describe("Stillstandsgruende Markdown copy button (OEE-32)", () => {
  it("sits next to CSV herunterladen and copies the Markdown table, showing Kopiert for 2 seconds", async () => {
    const writeText = mockClipboard(async () => undefined);
    render(<Stillstandsgruende rows={rows} theme="graphite" />);
    const btn = screen.getByRole("button", { name: "Als Markdown kopieren" });
    expect(btn).toBeEnabled();
    expect(btn.previousElementSibling).toBe(
      screen.getByRole("button", { name: "CSV herunterladen" })
    );

    vi.useFakeTimers({ shouldAdvanceTime: true });
    fireEvent.click(btn);
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
    expect(writeText.mock.calls.at(0)?.at(0)).toBe(buildStillstandMarkdown(rows));
    await waitFor(() => expect(btn).toHaveTextContent("Kopiert"));
    expect(document.querySelector("[role=status][aria-live=polite]")).toHaveTextContent(
      "Stillstandsgründe als Markdown kopiert"
    );

    act(() => {
      vi.advanceTimersByTime(2100);
    });
    expect(btn).toHaveTextContent("Als Markdown kopieren");
  });

  it("shows a short failure note when the clipboard refuses", async () => {
    mockClipboard(async () => {
      throw new Error("denied");
    });
    render(<Stillstandsgruende rows={rows} theme="khaki" />);
    fireEvent.click(screen.getByRole("button", { name: "Als Markdown kopieren" }));
    await waitFor(() =>
      expect(document.querySelector("[role=status][aria-live=polite]")).toHaveTextContent(
        "Kopieren fehlgeschlagen"
      )
    );
    expect(
      screen.getByText("Kopieren fehlgeschlagen", { selector: ".copy-failed" })
    ).toBeInTheDocument();
  });

  it("is disabled when there are no stops", () => {
    render(<Stillstandsgruende rows={[]} theme="graphite" />);
    expect(screen.getByRole("button", { name: "Als Markdown kopieren" })).toBeDisabled();
  });
});
