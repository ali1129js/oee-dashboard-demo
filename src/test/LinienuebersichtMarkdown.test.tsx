import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Linienuebersicht } from "@/pages/Linienuebersicht";
import { baueAlleLinienPlaene, vergleicheLinien } from "@/lib/linien";
import { buildLinienMarkdown } from "@/lib/linienMarkdown";

function mockClipboard(impl: () => Promise<void>) {
  const writeText = vi.fn(impl);
  Object.defineProperty(navigator, "clipboard", {
    value: { writeText },
    configurable: true,
  });
  return writeText;
}

function renderPage() {
  return render(
    <Linienuebersicht
      nowMin={600}
      speed={0}
      onSpeed={() => undefined}
      onReset={() => undefined}
    />
  );
}

afterEach(() => {
  vi.useRealTimers();
});

describe("Linienuebersicht Markdown copy button (OEE-31)", () => {
  it("sits next to CSV herunterladen and copies the Markdown table, showing Kopiert for 2 seconds", async () => {
    const writeText = mockClipboard(async () => undefined);
    renderPage();
    const btn = screen.getByRole("button", { name: "Als Markdown kopieren" });
    expect(btn).toBeEnabled();
    expect(btn.previousElementSibling).toBe(
      screen.getByRole("button", { name: "CSV herunterladen" })
    );

    vi.useFakeTimers({ shouldAdvanceTime: true });
    fireEvent.click(btn);
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
    const vergleich = vergleicheLinien(baueAlleLinienPlaene(), 600);
    expect(writeText.mock.calls.at(0)?.at(0)).toBe(
      buildLinienMarkdown(vergleich.linien, vergleich.durchschnittOee)
    );
    await waitFor(() => expect(btn).toHaveTextContent("Kopiert"));
    expect(document.querySelector("[role=status][aria-live=polite]")).toHaveTextContent(
      "Linienübersicht als Markdown kopiert"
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
    renderPage();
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
});
