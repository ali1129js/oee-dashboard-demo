import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { afterEach, describe, expect, it } from "vitest";
import { App } from "@/App";

afterEach(() => {
  cleanup();
  window.location.hash = "";
});

// jsdom has no layout, so colour contrast cannot be judged here. Every other rule of these tags
// runs, and no rule is switched off to make the test pass.
const OPTIONS: axe.RunOptions = {
  runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] },
  rules: { "color-contrast": { enabled: false } },
};

async function violations(): Promise<string[]> {
  const results = await axe.run(document.body, OPTIONS);
  return results.violations.map(
    (v) =>
      v.id + " (" + v.impact + "): " + v.nodes.map((n) => n.target.join(" ")).join(" | ")
  );
}

const PAGES = ["Übersicht", "Linienübersicht", "Historie", "Einstellungen"] as const;

describe("axe: dashboard pages (OEE-13)", () => {
  for (const page of PAGES) {
    it("finds no violations on " + page, async () => {
      const user = userEvent.setup();
      render(<App />);
      if (page !== "Übersicht") {
        await user.click(screen.getByRole("link", { name: page }));
      }
      expect(screen.getByRole("link", { name: page })).toHaveAttribute(
        "aria-current",
        "page"
      );
      expect(await violations()).toEqual([]);
    });
  }
});
