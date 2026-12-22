import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { App } from "@/App";

beforeEach(() => {
  window.location.hash = "#uebersicht";
  localStorage.clear();
});

afterEach(() => {
  cleanup();
});

describe("OEE dashboard keyboard shortcuts (OEE-18)", () => {
  it("switches between all 4 views with keys 1-4", () => {
    render(<App />);

    fireEvent.keyDown(window, { key: "2" });
    expect(window.location.hash).toBe("#linienuebersicht");

    fireEvent.keyDown(window, { key: "3" });
    expect(window.location.hash).toBe("#historie");

    fireEvent.keyDown(window, { key: "4" });
    expect(window.location.hash).toBe("#einstellungen");

    fireEvent.keyDown(window, { key: "1" });
    expect(window.location.hash).toBe("#uebersicht");
  });

  it("toggles simulation play/pause with Space and ignores inputs/buttons/modifiers", () => {
    render(<App />);
    const pauseBtn = screen.getByRole("radio", { name: "Pause" });
    const speed1Btn = screen.getByRole("radio", { name: "1x" });
    expect(pauseBtn).toHaveAttribute("aria-checked", "true");

    fireEvent.keyDown(window, { key: " " });
    expect(speed1Btn).toHaveAttribute("aria-checked", "true");

    fireEvent.keyDown(window, { key: " " });
    expect(pauseBtn).toHaveAttribute("aria-checked", "true");

    // Modifier keys ignored
    fireEvent.keyDown(window, { key: "3", ctrlKey: true });
    expect(window.location.hash).toBe("#uebersicht");

    // Key inside button ignored
    fireEvent.keyDown(pauseBtn, { key: "3" });
    expect(window.location.hash).toBe("#uebersicht");
  });
});
