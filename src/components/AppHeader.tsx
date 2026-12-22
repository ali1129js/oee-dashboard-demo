import { useEffect, useRef, useState } from "react";
import { MotionToggle } from "@/components/MotionToggle";
import { PAGE_IDS, PAGE_LABELS, type PageId } from "@/lib/navigation";
import { isTypingTarget, SHORTCUTS } from "@/lib/shortcuts";
import {
  DEMO_DATUM,
  LINIE_NAME,
  LINIE_UNTERTITEL,
  SCHICHT_IDS,
  SCHICHTEN,
  type SchichtId,
} from "@/lib/types";
import {
  THEME_LABELS,
  THEME_NAMES,
  type MotionName,
  type ThemeName,
} from "@/theme/colors";

type Props = {
  page: PageId;
  schichtId: SchichtId;
  onSchicht: (id: SchichtId) => void;
  theme: ThemeName;
  onTheme: (theme: ThemeName) => void;
  motion: MotionName;
  onMotion: (motion: MotionName) => void;
  reducedMotion: boolean;
};

export function AppHeader({
  page,
  schichtId,
  onSchicht,
  theme,
  onTheme,
  motion,
  onMotion,
  reducedMotion,
}: Props) {
  const [helpOpen, setHelpOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  function openHelp(opener?: HTMLElement | null) {
    returnFocusRef.current =
      opener ??
      (document.activeElement instanceof HTMLElement
        ? document.activeElement
        : triggerRef.current);
    setHelpOpen(true);
  }

  function closeHelp() {
    setHelpOpen(false);
    const target = returnFocusRef.current ?? triggerRef.current;
    returnFocusRef.current = null;
    if (target && target.isConnected) {
      target.focus();
    }
  }

  useEffect(() => {
    if (helpOpen) {
      closeRef.current?.focus();
    }
  }, [helpOpen]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }
      if (event.key === "Escape" && helpOpen) {
        event.preventDefault();
        closeHelp();
        return;
      }
      if (event.key === "?") {
        if (isTypingTarget(event.target)) return;
        event.preventDefault();
        if (helpOpen) {
          closeHelp();
        } else {
          openHelp();
        }
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [helpOpen]);

  return (
    <header className="topbar">
      <div className="topbar__inner">
        <div className="brand">
          <svg
            className="brand__mark"
            viewBox="0 0 32 32"
            width="32"
            height="32"
            aria-hidden="true"
          >
            <rect width="32" height="32" rx="8" fill="currentColor" />
            <path
              d="M8 21l5-6 4 3 7-9"
              fill="none"
              stroke="#fff"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <div>
            <p className="brand__title">{LINIE_NAME}</p>
            <p className="brand__sub">{LINIE_UNTERTITEL}</p>
          </div>
        </div>

        <nav className="nav" aria-label="Seiten">
          {PAGE_IDS.map((id) => (
            <a
              key={id}
              className="nav__item"
              href={`#${id}`}
              aria-current={page === id ? "page" : undefined}
            >
              {PAGE_LABELS[id]}
            </a>
          ))}
        </nav>

        <div className="topbar__meta">
          <div className="segmented wrap" role="radiogroup" aria-label="Schicht">
            {SCHICHT_IDS.map((id) => (
              <button
                key={id}
                type="button"
                className="segment"
                role="radio"
                aria-checked={schichtId === id}
                onClick={() => onSchicht(id)}
              >
                {SCHICHTEN[id].name}
              </button>
            ))}
          </div>
          <p className="meta-chip">
            <time dateTime="2026-11-19">{DEMO_DATUM}</time>
          </p>
          <div className="theme-tools">
            <div role="group" aria-label="Farbschema" className="segmented wrap">
              {THEME_NAMES.map((name) => (
                <button
                  key={name}
                  type="button"
                  className="segment"
                  aria-pressed={theme === name}
                  onClick={() => onTheme(name)}
                >
                  {THEME_LABELS[name]}
                </button>
              ))}
            </div>
            <MotionToggle
              value={motion}
              onChange={onMotion}
              reducedMotion={reducedMotion}
            />
            <button
              ref={triggerRef}
              type="button"
              className="btn shortcut-help-btn"
              aria-label="Tastenkürzel (?)"
              aria-haspopup="dialog"
              aria-expanded={helpOpen}
              onClick={() => openHelp(triggerRef.current)}
            >
              ?
            </button>
            <button
              type="button"
              className="btn print-btn"
              onClick={() => window.print()}
            >
              Drucken
            </button>
          </div>
        </div>
      </div>

      {helpOpen && (
        <div
          className="shortcut-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeHelp();
          }}
        >
          <div
            className="shortcut-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="shortcuts-dialog-title"
          >
            <div className="shortcut-dialog__head">
              <h2 id="shortcuts-dialog-title">Tastenkürzel</h2>
              <button ref={closeRef} type="button" className="btn" onClick={closeHelp}>
                Schließen
              </button>
            </div>
            <dl className="shortcut-list">
              {SHORTCUTS.map((item) => (
                <div key={item.keys} className="shortcut-list__row">
                  <dt>
                    <kbd>{item.keys}</kbd>
                  </dt>
                  <dd>{item.description}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      )}
    </header>
  );
}
