import type { GameEvent, GameSfx } from './types';

type Listener = (event: GameEvent) => void;

export class EventBus {
  private readonly listeners = new Set<Listener>();

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  emit(event: GameEvent): void {
    for (const listener of this.listeners) listener(event);
  }

  sfx(name: GameSfx): void {
    this.emit({ type: 'sfx', name });
  }

  message(text: string, ticks = 150): void {
    this.emit({ type: 'message', text, ticks });
  }
}
