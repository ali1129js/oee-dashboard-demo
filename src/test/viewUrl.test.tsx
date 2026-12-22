import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { App } from "@/App";

afterEach(() => {
  window.history.replaceState(null, "", "/");
});

describe("URL ?view= sync", () => {
  it("opens directly to the view specified in ?view=", () => {
    window.history.replaceState(null, "", "/?view=historie");
    render(<App />);
    expect(screen.getByRole("link", { name: "Historie" })).toHaveAttribute(
      "aria-current",
      "page"
    );
  });

  it("falls back to Übersicht for an unknown ?view= value", () => {
    window.history.replaceState(null, "", "/?view=does-not-exist");
    render(<App />);
    expect(screen.getByRole("link", { name: "Übersicht" })).toHaveAttribute(
      "aria-current",
      "page"
    );
  });

  it("updates ?view= via history.replaceState when pressing 1-4 shortcuts", async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.keyboard("2");
    expect(new URLSearchParams(window.location.search).get("view")).toBe(
      "linienuebersicht"
    );
    await user.keyboard("4");
    expect(new URLSearchParams(window.location.search).get("view")).toBe("einstellungen");
    await user.keyboard("1");
    expect(new URLSearchParams(window.location.search).get("view")).toBe("uebersicht");
  });
});
