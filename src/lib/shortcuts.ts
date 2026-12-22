export type ShortcutEntry = {
  keys: string;
  description: string;
};

export const SHORTCUTS: readonly ShortcutEntry[] = [
  { keys: "Leertaste", description: "Simulation starten oder pausieren" },
  { keys: "1", description: "Zur Übersicht wechseln" },
  { keys: "2", description: "Zur Linienübersicht wechseln" },
  { keys: "3", description: "Zur Historie wechseln" },
  { keys: "4", description: "Zu den Einstellungen wechseln" },
  { keys: "?", description: "Tastenkürzel-Hilfe öffnen oder schließen" },
  { keys: "Esc", description: "Dialog schließen" },
];

export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    tag === "BUTTON" ||
    tag === "A" ||
    tag === "SUMMARY" ||
    target.isContentEditable
  );
}
