export type EngineEvent =
  | { type: 'sound'; name: string }
  | { type: 'notice'; text: string; ticks: number }
  | { type: 'shake'; intensity: number }
  | { type: 'hitstop'; frames: number }
  | { type: 'parry_perfect'; x: number; y: number }
  | { type: 'relic_pickup'; itemId: string; name: string; count: number }
  | { type: 'enemy_death'; enemyId: string; x: number; y: number }
  | { type: 'crate_break'; x: number; y: number };

type Listener = (event: EngineEvent) => void;

export class EventBus {
  private readonly listeners = new Set<Listener>();

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  emit(event: EngineEvent): void {
    for (const listener of this.listeners) listener(event);
  }

  sound(name: string): void {
    if (!name) return; // 2.2-S: kein gegner-eigener Ton und kein Ersatz -> stumm
    this.emit({ type: 'sound', name });
  }

  notice(text: string, ticks = 150): void {
    this.emit({ type: 'notice', text, ticks });
  }
}
