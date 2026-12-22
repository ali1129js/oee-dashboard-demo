import { describe, expect, it } from "vitest";
import { DEMO_EINSTELLUNGEN, LAST_KW_STANDARD } from "./einstellungen";
import {
  EINSTELLUNGEN_BACKUP_VERSION,
  parseEinstellungenBackup,
  serializeEinstellungenBackup,
} from "./einstellungenBackup";

describe("einstellungenBackup (OEE-22)", () => {
  it("round-trips a v1 backup envelope", () => {
    const custom = {
      ...DEMO_EINSTELLUNGEN,
      seed: 42,
      defaultSpeed: 10 as const,
      bundesland: "BB" as const,
      lastKw: 240,
    };
    const json = serializeEinstellungenBackup(custom);
    const parsedJson = JSON.parse(json) as { version: number; einstellungen: unknown };
    expect(parsedJson.version).toBe(EINSTELLUNGEN_BACKUP_VERSION);

    const res = parseEinstellungenBackup(json);
    expect(res).toEqual({ ok: true, einstellungen: custom });
  });

  it("migrates a legacy v0 / unversioned settings file without wiping fields", () => {
    const legacy = JSON.stringify({
      seed: 1234,
      defaultSpeed: 1,
      schichtZiel: {
        verfuegbarkeit: 0.9,
        leistung: 0.95,
        qualitaet: 0.99,
        oee: 0.85,
      },
    });
    const res = parseEinstellungenBackup(legacy);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.migratedFrom).toBe(0);
      expect(res.einstellungen.seed).toBe(1234);
      expect(res.einstellungen.bundesland).toBe("BE");
      expect(res.einstellungen.lastKw).toBe(LAST_KW_STANDARD);
    }
  });

  it("migrates an explicit version 0 envelope", () => {
    const v0 = JSON.stringify({
      version: 0,
      einstellungen: {
        seed: 77,
        defaultSpeed: 60,
        schichtZiel: DEMO_EINSTELLUNGEN.schichtZiel,
      },
    });
    const res = parseEinstellungenBackup(v0);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.migratedFrom).toBe(0);
      expect(res.einstellungen.seed).toBe(77);
    }
  });

  it("rejects malformed JSON, invalid values, and unsupported future versions", () => {
    expect(parseEinstellungenBackup("{not json").ok).toBe(false);
    expect(parseEinstellungenBackup("[]").ok).toBe(false);
    expect(
      parseEinstellungenBackup(
        JSON.stringify({ version: 99, einstellungen: DEMO_EINSTELLUNGEN })
      ).ok
    ).toBe(false);
    expect(
      parseEinstellungenBackup(
        JSON.stringify({
          version: 1,
          einstellungen: { ...DEMO_EINSTELLUNGEN, lastKw: -5 },
        })
      ).ok
    ).toBe(false);
  });
});
