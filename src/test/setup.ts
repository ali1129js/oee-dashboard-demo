import { afterEach, beforeEach, vi } from "vitest";
import { MARKTDATEN_CACHE_PREFIX } from "@/lib/marktdaten";
import { EINSTELLUNGEN_KEY } from "@/lib/einstellungen";

// Tests never hit the network: every request fails unless a test mocks fetch itself.
beforeEach(() => {
  vi.stubGlobal(
    "fetch",
    vi.fn(() => Promise.reject(new Error("Netzwerk in Tests gesperrt")))
  );
});

afterEach(async () => {
  vi.unstubAllGlobals();
  if (typeof window === "undefined") return;
  const { cleanup } = await import("@testing-library/react");
  cleanup();
  window.location.hash = "";
  window.localStorage.removeItem(EINSTELLUNGEN_KEY);
  for (const key of Object.keys(window.localStorage)) {
    if (key.startsWith(MARKTDATEN_CACHE_PREFIX)) window.localStorage.removeItem(key);
  }
});

if (typeof window !== "undefined") {
  await import("@testing-library/jest-dom/vitest");
  if (typeof window.matchMedia !== "function") {
    window.matchMedia = (query: string) =>
      ({
        matches: false,
        media: query,
        onchange: null,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        addListener: () => undefined,
        removeListener: () => undefined,
        dispatchEvent: () => false,
      }) as MediaQueryList;
  }
  if (typeof window.ResizeObserver !== "function") {
    window.ResizeObserver = class {
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    };
  }
}
