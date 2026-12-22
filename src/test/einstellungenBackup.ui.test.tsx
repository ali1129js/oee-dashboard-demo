import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DEMO_EINSTELLUNGEN } from "@/lib/einstellungen";
import { serializeEinstellungenBackup } from "@/lib/einstellungenBackup";
import { Einstellungen } from "@/pages/Einstellungen";

describe("Einstellungen JSON backup UI (OEE-22)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("exports a versioned JSON backup on click", async () => {
    const blobParts: BlobPart[] = [];
    const OriginalBlob = globalThis.Blob;
    class CapturingBlob extends OriginalBlob {
      constructor(parts?: BlobPart[], options?: BlobPropertyBag) {
        super(parts, options);
        if (parts) blobParts.push(...parts);
      }
    }
    vi.stubGlobal("Blob", CapturingBlob);
    const createUrl = vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:oee-test");
    const revokeUrl = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    const user = userEvent.setup();
    render(
      <Einstellungen
        einstellungen={DEMO_EINSTELLUNGEN}
        onSave={() => {}}
        onReset={() => {}}
      />
    );

    await user.click(screen.getByRole("button", { name: "Backup exportieren" }));
    expect(createUrl).toHaveBeenCalledTimes(1);
    expect(revokeUrl).toHaveBeenCalledWith("blob:oee-test");
    const parsed = JSON.parse(String(blobParts[0])) as { version: number };
    expect(parsed.version).toBe(1);
  });

  it("imports a valid backup and calls onSave", async () => {
    const onSave = vi.fn();
    render(
      <Einstellungen
        einstellungen={DEMO_EINSTELLUNGEN}
        onSave={onSave}
        onReset={() => {}}
      />
    );

    const payload = serializeEinstellungenBackup({
      ...DEMO_EINSTELLUNGEN,
      seed: 999,
      lastKw: 310,
    });
    const file = new File([payload], "backup.json", { type: "application/json" });
    const input = screen.getByLabelText("Backup-Datei auswählen");
    fireEvent.change(input, { target: { files: [file] } });

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave.mock.calls[0]?.[0]).toMatchObject({ seed: 999, lastKw: 310 });
    expect(screen.getByText(/erfolgreich importiert/i)).toBeInTheDocument();
  });

  it("shows an alert and does not overwrite settings on a malformed file", async () => {
    const onSave = vi.fn();
    render(
      <Einstellungen
        einstellungen={DEMO_EINSTELLUNGEN}
        onSave={onSave}
        onReset={() => {}}
      />
    );

    const badFile = new File(["{broken"], "bad.json", { type: "application/json" });
    const input = screen.getByLabelText("Backup-Datei auswählen");
    fireEvent.change(input, { target: { files: [badFile] } });

    expect(await screen.findByRole("alert")).toHaveTextContent(/nicht verändert/i);
    expect(onSave).not.toHaveBeenCalled();
  });
});
