import { describe, expect, it } from "vitest";
import {
  buildViewUrl,
  DEFAULT_VIEW,
  resolveInitialPage,
  viewFromSearch,
} from "@/lib/viewUrl";

describe("viewUrl", () => {
  it("parses valid ?view= params and rejects unknown or empty values", () => {
    expect(viewFromSearch("?view=historie")).toBe("historie");
    expect(viewFromSearch("?foo=1&view=einstellungen")).toBe("einstellungen");
    expect(viewFromSearch("?view=unknown")).toBeNull();
    expect(viewFromSearch("")).toBeNull();
  });

  it("prefers valid ?view= over #hash and falls back to default view", () => {
    expect(resolveInitialPage("?view=historie", "#linienuebersicht")).toBe("historie");
    expect(resolveInitialPage("?view=nope", "#linienuebersicht")).toBe(
      "linienuebersicht"
    );
    expect(resolveInitialPage("?view=nope", "")).toBe(DEFAULT_VIEW);
  });

  it("builds a relative URL preserving other search params", () => {
    expect(buildViewUrl("/", "?foo=bar", "historie")).toBe(
      "/?foo=bar&view=historie#historie"
    );
    expect(buildViewUrl("/demo/", "?view=uebersicht", "einstellungen")).toBe(
      "/demo/?view=einstellungen#einstellungen"
    );
  });
});
