import { useCallback, useEffect, useRef, useState } from "react";
import type { AbrufErgebnis } from "@/lib/marktdaten";

export type AbrufStatus<T> =
  | { status: "laedt" }
  | {
      status: "ok";
      daten: T;
      abgerufen: string;
      laedtNeu?: boolean;
      neuLadenFehler?: boolean;
    }
  | { status: "fehler" };

export type AbrufRueckgabe<T> = AbrufStatus<T> & {
  neuLaden: () => void;
};

/** Runs an optional loader once per key; failure is a state, never a throw. */
export function useAbruf<T>(
  key: string,
  lader: (optionen?: { cacheUmgehen?: boolean }) => Promise<AbrufErgebnis<T>>
): AbrufRueckgabe<T> {
  const [state, setState] = useState<{ key: string; value: AbrufStatus<T> }>({
    key,
    value: { status: "laedt" },
  });
  const laderRef = useRef(lader);
  laderRef.current = lader;
  const laufRef = useRef(0);

  const ausfuehren = useCallback(
    (cacheUmgehen: boolean) => {
      const lauf = ++laufRef.current;
      if (cacheUmgehen) {
        setState((prev) =>
          prev.key === key && prev.value.status === "ok"
            ? { key, value: { ...prev.value, laedtNeu: true, neuLadenFehler: false } }
            : { key, value: { status: "laedt" } }
        );
      }
      laderRef
        .current({ cacheUmgehen })
        .then((r) => {
          if (laufRef.current !== lauf) return;
          if (r.ok) {
            setState({
              key,
              value: {
                status: "ok",
                daten: r.daten,
                abgerufen: r.abgerufen,
                laedtNeu: false,
                neuLadenFehler: Boolean(r.neuLadenFehlgeschlagen),
              },
            });
          } else {
            setState((prev) =>
              cacheUmgehen && prev.key === key && prev.value.status === "ok"
                ? {
                    key,
                    value: { ...prev.value, laedtNeu: false, neuLadenFehler: true },
                  }
                : { key, value: { status: "fehler" } }
            );
          }
        })
        .catch(() => {
          if (laufRef.current !== lauf) return;
          setState((prev) =>
            cacheUmgehen && prev.key === key && prev.value.status === "ok"
              ? {
                  key,
                  value: { ...prev.value, laedtNeu: false, neuLadenFehler: true },
                }
              : { key, value: { status: "fehler" } }
          );
        });
    },
    [key]
  );

  useEffect(() => {
    ausfuehren(false);
    return () => {
      laufRef.current += 1;
    };
  }, [ausfuehren]);

  const neuLaden = useCallback(() => {
    ausfuehren(true);
  }, [ausfuehren]);

  const current: AbrufStatus<T> = state.key === key ? state.value : { status: "laedt" };
  return { ...current, neuLaden };
}
