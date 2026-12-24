import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { buildHistorieMarkdown } from "@/lib/historieMarkdown";
import { baueHistorie } from "@/lib/historie";
import { Historie } from "@/pages/Historie";

function stubClipboard(writeText: (text: string) => Promise<void>) {
  const spy = vi.fn(writeText);
  Object.defineProperty(navigator, "clipboard", {
    value: { writeText: spy },
    configurable: true,
  });
  return spy;
}

async function downloadedMarkdown(): Promise<string> {
  let captured: Blob | null = null;
  const origCreate = URL.createObjectURL;
  const origRevoke = URL.revokeObjectURL;
  URL.createObjectURL = vi.fn((blob: Blob) => {
    captured = blob;
    return "blob:md-copy-test";
  });
  URL.revokeObjectURL = vi.fn();
  const clickSpy = vi
    .spyOn(HTMLAnchorElement.prototype, "click")
    .mockImplementation(() => {});
  try {
    fireEvent.click(screen.getByRole("button", { name: "Download .md" }));
    expect(captured).not.toBeNull();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsText(captured as unknown as Blob);
    });
  } finally {
    clickSpy.mockRestore();
    URL.createObjectURL = origCreate;
    URL.revokeObjectURL = origRevoke;
  }
}

function copyStatus(): HTMLElement {
  const el = document.querySelector<HTMLElement>('.export-actions [role="status"]');
  if (!el) throw new Error("copy status missing");
  return el;
}

describe("Historie: Als Markdown kopieren (OEE-29)", () => {
  afterEach(() => {
    vi.useRealTimers();
    Reflect.deleteProperty(navigator, "clipboard");
  });

  it("shows the copy button next to Download .md", () => {
    render(<Historie theme="khaki" />);
    const download = screen.getByRole("button", { name: "Download .md" });
    const copy = screen.getByRole("button", { name: "Als Markdown kopieren" });
    expect(download.nextElementSibling).toBe(copy);
  });

  it("copies exactly the Markdown that Download .md saves and shows Kopiert for 2 seconds", async () => {
    const writeText = stubClipboard(async () => {});
    render(<Historie theme="khaki" />);
    const expected = await downloadedMarkdown();
    vi.useFakeTimers();
    expect(expected).toBe(buildHistorieMarkdown({ historie: baueHistorie() }));

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Als Markdown kopieren" }));
    });

    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText).toHaveBeenCalledWith(expected);
    expect(screen.getByRole("button", { name: "Kopiert" })).toBeTruthy();
    const status = copyStatus();
    expect(status.getAttribute("aria-live")).toBe("polite");
    expect(status.textContent).toBe("Historie als Markdown kopiert");

    act(() => {
      vi.advanceTimersByTime(1999);
    });
    expect(screen.getByRole("button", { name: "Kopiert" })).toBeTruthy();
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(screen.getByRole("button", { name: "Als Markdown kopieren" })).toBeTruthy();
    expect(copyStatus().textContent).toBe("");
  });

  it("shows a short failure note when the clipboard refuses", async () => {
    stubClipboard(async () => {
      throw new Error("denied");
    });
    render(<Historie theme="khaki" />);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Als Markdown kopieren" }));
    });
    expect(screen.getByRole("button", { name: "Als Markdown kopieren" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Kopiert" })).toBeNull();
    expect(document.querySelector(".copy-failed")?.textContent).toBe(
      "Kopieren fehlgeschlagen"
    );
    expect(copyStatus().textContent).toBe("Kopieren fehlgeschlagen");
  });

  it("shows the failure note when the clipboard API is missing", async () => {
    Object.defineProperty(navigator, "clipboard", {
      value: undefined,
      configurable: true,
    });
    render(<Historie theme="khaki" />);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Als Markdown kopieren" }));
    });
    expect(document.querySelector(".copy-failed")?.textContent).toBe(
      "Kopieren fehlgeschlagen"
    );
  });
});
