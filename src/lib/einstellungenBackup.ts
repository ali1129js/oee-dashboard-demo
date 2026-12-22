import { z } from "zod";
import { EinstellungenSchema, type Einstellungen } from "./einstellungen";

export const EINSTELLUNGEN_BACKUP_VERSION = 1 as const;

export type EinstellungenBackupV1 = {
  version: typeof EINSTELLUNGEN_BACKUP_VERSION;
  einstellungen: Einstellungen;
};

const EnvelopeSchema = z.object({
  version: z.number().int(),
  einstellungen: z.unknown(),
});

export type BackupParseResult =
  | { ok: true; einstellungen: Einstellungen; migratedFrom?: number }
  | { ok: false; error: string };

/** Serialize settings into a versioned JSON backup envelope. */
export function serializeEinstellungenBackup(einstellungen: Einstellungen): string {
  const validated = EinstellungenSchema.parse(einstellungen);
  const payload: EinstellungenBackupV1 = {
    version: EINSTELLUNGEN_BACKUP_VERSION,
    einstellungen: validated,
  };
  return JSON.stringify(payload, null, 2) + "\n";
}

/**
 * Validate and migrate a JSON backup without ever wiping existing data on failure.
 * Accepts:
 * - Current v1 envelope: { version: 1, einstellungen: { ... } }
 * - Legacy v0 envelope ({ version: 0, einstellungen: ... }) or raw legacy settings object
 *   missing newer fields (bundesland, lastKw), which get safe defaults.
 */
export function parseEinstellungenBackup(raw: string): BackupParseResult {
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return {
      ok: false,
      error: "Ungültige JSON-Datei. Einstellungen wurden nicht verändert.",
    };
  }

  if (json === null || typeof json !== "object" || Array.isArray(json)) {
    return {
      ok: false,
      error: "Ungültiges Backup-Format. Einstellungen wurden nicht verändert.",
    };
  }

  const envelope = EnvelopeSchema.safeParse(json);
  if (envelope.success) {
    if (envelope.data.version > EINSTELLUNGEN_BACKUP_VERSION) {
      return {
        ok: false,
        error: `Nicht unterstützte Backup-Version (${envelope.data.version}). Einstellungen wurden nicht verändert.`,
      };
    }
    if (envelope.data.version < 0) {
      return {
        ok: false,
        error: "Ungültige Backup-Version. Einstellungen wurden nicht verändert.",
      };
    }
    const parsed = EinstellungenSchema.safeParse(envelope.data.einstellungen);
    if (!parsed.success) {
      return {
        ok: false,
        error: "Ungültige Werte im Backup. Einstellungen wurden nicht verändert.",
      };
    }
    return envelope.data.version < EINSTELLUNGEN_BACKUP_VERSION
      ? { ok: true, einstellungen: parsed.data, migratedFrom: envelope.data.version }
      : { ok: true, einstellungen: parsed.data };
  }

  // Legacy raw settings object (pre-versioning v0): migrate safely with defaults
  if ("version" in json) {
    return {
      ok: false,
      error: "Ungültige Backup-Struktur. Einstellungen wurden nicht verändert.",
    };
  }
  const legacy = EinstellungenSchema.safeParse(json);
  if (!legacy.success) {
    return {
      ok: false,
      error: "Ungültige Werte im Backup. Einstellungen wurden nicht verändert.",
    };
  }
  return { ok: true, einstellungen: legacy.data, migratedFrom: 0 };
}

export function downloadEinstellungenBackup(einstellungen: Einstellungen): void {
  const json = serializeEinstellungenBackup(einstellungen);
  const blob = new Blob([json], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "oee-einstellungen-backup.json";
  a.click();
  URL.revokeObjectURL(url);
}

export function readBackupFileText(file: File): Promise<string> {
  if (typeof file.text === "function") {
    return file.text();
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () =>
      reject(reader.error ?? new Error("Datei konnte nicht gelesen werden."));
    reader.readAsText(file);
  });
}
