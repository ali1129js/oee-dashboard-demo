import { useCallback, useEffect, useState } from "react";
import { pageFromHash, type PageId } from "@/lib/navigation";
import { buildViewUrl, resolveInitialPage } from "@/lib/viewUrl";

function syncViewUrl(id: PageId) {
  if (typeof window === "undefined") return;
  const nextUrl = buildViewUrl(window.location.pathname, window.location.search, id);
  window.history.replaceState(null, "", nextUrl);
}

export function useHashPage(): { page: PageId; setPage: (id: PageId) => void } {
  const [page, setPageState] = useState<PageId>(() =>
    typeof window === "undefined"
      ? "uebersicht"
      : resolveInitialPage(window.location.search, window.location.hash)
  );

  useEffect(() => {
    function onHash() {
      const next = pageFromHash(window.location.hash);
      setPageState(next);
      syncViewUrl(next);
    }
    function onPopState() {
      setPageState(resolveInitialPage(window.location.search, window.location.hash));
    }
    window.addEventListener("hashchange", onHash);
    window.addEventListener("popstate", onPopState);
    return () => {
      window.removeEventListener("hashchange", onHash);
      window.removeEventListener("popstate", onPopState);
    };
  }, []);

  const setPage = useCallback((id: PageId) => {
    setPageState(id);
    syncViewUrl(id);
  }, []);

  return { page, setPage };
}
