import { PAGE_IDS, pageFromHash, type PageId } from "@/lib/navigation";

export const DEFAULT_VIEW: PageId = "uebersicht";

/** Parses ?view=<page> from a URL query string; returns null when missing or unknown. */
export function viewFromSearch(search: string): PageId | null {
  const params = new URLSearchParams(search);
  const raw = params.get("view");
  if (!raw) return null;
  return PAGE_IDS.includes(raw as PageId) ? (raw as PageId) : null;
}

/** Resolves initial active view: valid ?view= wins, then valid #hash, else default. */
export function resolveInitialPage(search: string, hash: string): PageId {
  return viewFromSearch(search) ?? pageFromHash(hash);
}

/** Builds a relative URL with ?view=<page> synced while preserving other query params. */
export function buildViewUrl(
  pathname: string,
  search: string,
  page: PageId,
  includeHash = true
): string {
  const params = new URLSearchParams(search);
  params.set("view", page);
  const query = params.toString();
  const hash = includeHash ? `#${page}` : "";
  return `${pathname}?${query}${hash}`;
}
