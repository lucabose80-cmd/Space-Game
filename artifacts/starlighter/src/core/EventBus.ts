export type EngineEvent =
  | { type: 'sound'; name: string }
  | { type: 'notice'; text: string; ticks: number };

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
    this.emit({ type: 'sound', name });
  }

  notice(text: string, ticks = 150): void {
    this.emit({ type: 'notice', text, ticks });
  }
}
