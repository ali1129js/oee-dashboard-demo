import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  downloadKpiSummaryMarkdown,
  kpiSummaryMarkdownFilename,
} from "@/lib/kpiSummaryText";
import { DEMO_DATUM } from "@/lib/types";
import { Uebersicht } from "@/pages/Uebersicht";

function captureDownload() {
  let blob: Blob | null = null;
  let filename = "";
  vi.spyOn(URL, "createObjectURL").mockImplementation((b) => {
    blob = b as Blob;
    return "blob:kpi";
  });
  vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
    this: HTMLAnchorElement
  ) {
    filename = this.download;
  });
  return {
    filename: () => filename,
    text: () =>
      blob
        ? new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result ?? ""));
            reader.onerror = () => reject(reader.error);
            reader.readAsText(blob as Blob);
          })
        : Promise.resolve(""),
    type: () => (blob ? (blob as Blob).type : ""),
  };
}

/** The polite status span right after the .md download button. */
function downloadStatus(): HTMLElement {
  const el = screen.getByRole("button", {
    name: "KPI-Zusammenfassung als .md",
  }).nextElementSibling;
  if (!(el instanceof HTMLElement) || el.getAttribute("role") !== "status")
    throw new Error("status missing");
  return el;
}

describe("OEE-30 download KPI summary as .md", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("builds the file name oee-kpi-{schicht}-{datum}.md", () => {
    expect(kpiSummaryMarkdownFilename("frueh", "19.11.2026")).toBe(
      "oee-kpi-frueh-19.11.2026.md"
    );
    expect(kpiSummaryMarkdownFilename("nacht", "19.11.2026")).toBe(
      "oee-kpi-nacht-19.11.2026.md"
    );
    expect(kpiSummaryMarkdownFilename("spaet")).toBe(
      "oee-kpi-spaet-" + DEMO_DATUM + ".md"
    );
  });

  it("downloadKpiSummaryMarkdown saves the given text under that name", async () => {
    const dl = captureDownload();
    downloadKpiSummaryMarkdown("spaet", "Text", "01.01.2027");
    expect(dl.filename()).toBe("oee-kpi-spaet-01.01.2027.md");
    expect(await dl.text()).toBe("Text");
    expect(dl.type()).toContain("text/markdown");
  });

  it("shows the button next to the copy button and saves exactly the text the copy button copies", async () => {
    const dl = captureDownload();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });
    render(
      <Uebersicht
        nowMin={600}
        speed={0}
        onSpeed={() => {}}
        onReset={() => {}}
        theme="khaki"
        schichtId="spaet"
      />
    );
    const copy = screen.getByRole("button", { name: "KPI-Zusammenfassung kopieren" });
    const btn = screen.getByRole("button", { name: "KPI-Zusammenfassung als .md" });
    expect(copy.nextElementSibling).toBe(btn);

    fireEvent.click(copy);
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
    const copiedText = writeText.mock.calls[0]?.[0] as string;

    fireEvent.click(btn);
    expect(dl.filename()).toBe("oee-kpi-spaet-" + DEMO_DATUM + ".md");
    expect(await dl.text()).toBe(copiedText);
    expect(copiedText).toContain("OEE-Zusammenfassung (Spätschicht, ");
    expect(downloadStatus()).toHaveTextContent("Heruntergeladen");
  });

  it("clears the Heruntergeladen status after 2 seconds", () => {
    vi.useFakeTimers();
    captureDownload();
    render(
      <Uebersicht
        nowMin={600}
        speed={0}
        onSpeed={() => {}}
        onReset={() => {}}
        theme="khaki"
      />
    );
    fireEvent.click(screen.getByRole("button", { name: "KPI-Zusammenfassung als .md" }));
    expect(downloadStatus()).toHaveTextContent("Heruntergeladen");
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(downloadStatus()).toBeEmptyDOMElement();
  });
});
