/** Keyboard state for the preview. Never steals keys from form controls. */
const MOVE: Record<string, 'up' | 'down' | 'left' | 'right'> = {
  KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
};

export interface KeyboardState {
  held: Set<'up' | 'down' | 'left' | 'right'>;
  consumeRoll(): boolean;
  clear(): void;
  dispose(): void;
}

function isFormTarget(t: EventTarget | null): boolean {
  if (!(t instanceof HTMLElement)) return false;
  return !!t.closest('input, select, textarea, button, summary, [contenteditable="true"]');
}

export function createKeyboard(enabled: () => boolean): KeyboardState {
  const held = new Set<'up' | 'down' | 'left' | 'right'>();
  let rollQueued = false;
  const down = (e: KeyboardEvent): void => {
    if (!enabled() || e.altKey || e.ctrlKey || e.metaKey || isFormTarget(e.target)) return;
    const dir = MOVE[e.code];
    if (dir) { held.add(dir); e.preventDefault(); return; }
    if (e.code === 'Space') { if (!e.repeat) rollQueued = true; e.preventDefault(); }
  };
  const up = (e: KeyboardEvent): void => {
    const dir = MOVE[e.code];
    if (dir) held.delete(dir);
  };
  const clear = (): void => { held.clear(); rollQueued = false; };
  const vis = (): void => { if (document.hidden) clear(); };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  window.addEventListener('blur', clear);
  document.addEventListener('visibilitychange', vis);
  return {
    held,
    consumeRoll: () => { const r = rollQueued; rollQueued = false; return r; },
    clear,
    dispose: () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', clear);
      document.removeEventListener('visibilitychange', vis);
    },
  };
}
