import { useEffect } from 'react';

export interface ShortcutBinding {
  /** Combination like "mod+k", "g d", "/", "n" (case-insensitive). */
  key: string;
  handler: (e: KeyboardEvent) => void;
  /** Skip when focus is in an input/textarea/contenteditable. */
  ignoreOnInput?: boolean;
}

const INPUT_TAGS = ['INPUT', 'TEXTAREA', 'SELECT'];

function isTypingTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el) return false;
  return INPUT_TAGS.includes(el.tagName) || el.isContentEditable;
}

/**
 * Register global keyboard shortcuts. Pass a stable array (memoized) of
 * bindings. Supports single keys, "mod" (ctrl/cmd), and sequences ("g d").
 */
export function useKeyboardShortcuts(bindings: ShortcutBinding[]) {
  useEffect(() => {
    const sequences: Record<string, { first: string; second: string; handler: (e: KeyboardEvent) => void; ts: number }> = {};
    let lastKey = '';
    let lastKeyTime = 0;

    const onKeyDown = (e: KeyboardEvent) => {
      for (const b of bindings) {
        if (b.ignoreOnInput && isTypingTarget(e.target)) continue;

        // Sequence support: "g d" means press g then d quickly.
        const parts = b.key.split(' ');
        if (parts.length === 2) {
          if (e.key.toLowerCase() === parts[0]) {
            lastKey = parts[0];
            lastKeyTime = Date.now();
            return;
          }
          if (
            e.key.toLowerCase() === parts[1] &&
            lastKey === parts[0] &&
            Date.now() - lastKeyTime < 800 &&
            !isTypingTarget(e.target)
          ) {
            e.preventDefault();
            b.handler(e);
            lastKey = '';
            return;
          }
          continue;
        }

        // Single combination "mod+k"
        const tokens = b.key.toLowerCase().split('+');
        const main = tokens[tokens.length - 1];
        const needMod = tokens.includes('mod');
        const needShift = tokens.includes('shift');
        const needAlt = tokens.includes('alt');

        const modOk = needMod ? e.metaKey || e.ctrlKey : true;
        const shiftOk = needShift ? e.shiftKey : true;
        const altOk = needAlt ? e.altKey : true;

        if (e.key.toLowerCase() === main && modOk && shiftOk && altOk) {
          e.preventDefault();
          b.handler(e);
          return;
        }
        void sequences; // reserved for future sequence-map usage
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [bindings]);
}
