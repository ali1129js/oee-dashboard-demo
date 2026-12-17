import { useEffect, useState } from "react";
import type { AbrufErgebnis } from "@/lib/marktdaten";

export type AbrufStatus<T> =
  { status: "laedt" } | { status: "ok"; daten: T } | { status: "fehler" };

/** Runs an optional loader once per key; failure is a state, never a throw. */
export function useAbruf<T>(
  key: string,
  lader: () => Promise<AbrufErgebnis<T>>
): AbrufStatus<T> {
  const [state, setState] = useState<{ key: string; value: AbrufStatus<T> }>({
    key,
    value: { status: "laedt" },
  });
  useEffect(() => {
    let aktiv = true;
    lader()
      .then((r) => {
        if (aktiv)
          setState({
            key,
            value: r.ok ? { status: "ok", daten: r.daten } : { status: "fehler" },
          });
      })
      .catch(() => {
        if (aktiv) setState({ key, value: { status: "fehler" } });
      });
    return () => {
      aktiv = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return state.key === key ? state.value : { status: "laedt" };
}
