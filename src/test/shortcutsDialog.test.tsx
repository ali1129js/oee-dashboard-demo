import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { App } from "@/App";
import { SHORTCUTS } from "@/lib/shortcuts";

beforeEach(() => {
  window.location.hash = "#uebersicht";
  localStorage.clear();
});

afterEach(() => {
  cleanup();
});

describe("OEE shortcut help dialog (OEE-23)", () => {
  it("lists Space and 1-4 shortcuts in SHORTCUTS", () => {
    const keys = SHORTCUTS.map((s) => s.keys);
    expect(keys).toContain("Leertaste");
    expect(keys).toEqual(expect.arrayContaining(["1", "2", "3", "4", "?"]));
  });

  it("opens on button click, closes on Escape, and returns focus to trigger", () => {
    render(<App />);
    const trigger = screen.getByRole("button", { name: "Tastenkürzel (?)" });
    trigger.focus();
    fireEvent.click(trigger);

    const dialog = screen.getByRole("dialog", { name: "Tastenkürzel" });
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveTextContent("Leertaste");
    expect(dialog).toHaveTextContent("Zur Linienübersicht wechseln");

    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(document.activeElement).toBe(trigger);
  });

  it("opens on ? key and ignores ? when typing in an input", () => {
    render(<App />);
    fireEvent.keyDown(window, { key: "?" });
    expect(screen.getByRole("dialog", { name: "Tastenkürzel" })).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    const input = document.createElement("input");
    document.body.appendChild(input);
    try {
      fireEvent.keyDown(input, { key: "?" });
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    } finally {
      input.remove();
    }
  });
});
