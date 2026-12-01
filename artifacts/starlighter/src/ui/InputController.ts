import type { InputSnapshot } from '../core/types.ts';

export interface InputCallbacks {
  onToggleDebug: () => void;
  onToggleFullscreen: () => void;
  onToggleInventory: () => void;
  onToggleMap: () => void;
  onCloseModal: () => void;
  onTakeAllChest: () => boolean;
  onUserGesture: () => void;
}

export class InputController {
  private readonly keys = new Set<string>();
  private attackQueued = false;
  private dashQueued = false;
  private stimQueued = false;
  private swapWeaponQueued = false;
  private interactQueued = false;
  private shieldMouseHeld = false;
  private shieldWasHeld = false;
  private readonly callbacks: InputCallbacks;
  private readonly rootEl: HTMLElement;

  constructor(rootEl: HTMLElement, callbacks: InputCallbacks) {
    this.rootEl = rootEl;
    this.callbacks = callbacks;

    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    rootEl.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    rootEl.addEventListener('contextmenu', this.onContextMenu);
  }

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    this.callbacks.onUserGesture();
    if (e.code === 'F9') {
      e.preventDefault();
      this.callbacks.onToggleDebug();
      return;
    }
    if (e.code === 'F11') {
      e.preventDefault();
      this.callbacks.onToggleFullscreen();
      return;
    }
    if (e.code === 'Escape') {
      e.preventDefault();
      this.callbacks.onCloseModal();
      return;
    }
    if (!e.repeat && (e.code === 'KeyI' || e.code === 'Tab')) {
      e.preventDefault();
      this.callbacks.onToggleInventory();
      return;
    }
    if (!e.repeat && e.code === 'KeyM') {
      e.preventDefault();
      this.callbacks.onToggleMap();
      return;
    }

    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }

    if (!e.repeat && (e.code === 'KeyE' || e.code === 'Space')) {
      if (this.callbacks.onTakeAllChest()) {
        return;
      }
    }

    if (!e.repeat) {
      if (e.code === 'KeyJ') this.attackQueued = true;
      if (e.code === 'Space') this.dashQueued = true;
      if (e.code === 'KeyR' || e.code === 'KeyH') this.stimQueued = true;
      if (e.code === 'KeyQ') this.swapWeaponQueued = true;
      if (e.code === 'KeyE') this.interactQueued = true;
    }
    this.keys.add(e.code);
  };

  private readonly onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private readonly onMouseDown = (e: MouseEvent): void => {
    const target = e.target as HTMLElement | null;
    if (
      target &&
      (target.closest('button') ||
        target.closest('#debug-panel') ||
        target.closest('.ml-overlay') ||
        target.closest('.ml-map-overlay') ||
        target.closest('.ml-cargo-corner') ||
        target.closest('.ml-minimap'))
    ) {
      return;
    }
    this.callbacks.onUserGesture();
    if (e.button === 0) {
      this.attackQueued = true;
    } else if (e.button === 2) {
      this.shieldMouseHeld = true;
    }
  };

  private readonly onMouseUp = (e: MouseEvent): void => {
    if (e.button === 2) {
      this.shieldMouseHeld = false;
    }
  };

  private readonly onContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private readonly onBlur = (): void => {
    this.keys.clear();
    this.shieldMouseHeld = false;
    this.shieldWasHeld = false;
  };

  poll(): InputSnapshot {
    const moveX =
      (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
      (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0);
    const moveY =
      (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0) -
      (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0);

    const shieldHeld = this.keys.has('KeyK') || this.shieldMouseHeld;
    const shieldJustPressed = shieldHeld && !this.shieldWasHeld;
    this.shieldWasHeld = shieldHeld;

    const snapshot: InputSnapshot = {
      moveX,
      moveY,
      attackPressed: this.attackQueued,
      dashPressed: this.dashQueued,
      shieldHeld,
      shieldJustPressed,
      stimPressed: this.stimQueued,
      swapWeaponPressed: this.swapWeaponQueued,
      interactPressed: this.interactQueued,
    };

    this.attackQueued = false;
    this.dashQueued = false;
    this.stimQueued = false;
    this.swapWeaponQueued = false;
    this.interactQueued = false;
    return snapshot;
  }

  destroy(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    this.rootEl.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mouseup', this.onMouseUp);
    this.rootEl.removeEventListener('contextmenu', this.onContextMenu);
  }
}
