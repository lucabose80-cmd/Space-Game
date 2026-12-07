import type { EventBus } from '../core/EventBus.ts';

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private unsubscribe: (() => void) | null = null;

  constructor(bus: EventBus) {
    this.unsubscribe = bus.subscribe((event) => {
      if (event.type === 'sound') {
        this.play(event.name);
      }
    });
  }

  get isMuted(): boolean {
    return this.muted;
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  unlock(): void {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  play(name: string): void {
    if (this.muted) return;
    if (!this.ctx) this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;
    switch (name) {
      case 'sfx:slash':
        this.sweep('sawtooth', 520, 140, 0.08, 0.12, now);
        break;
      case 'sfx:slash_heavy':
        this.sweep('sawtooth', 380, 90, 0.14, 0.16, now);
        this.sweep('triangle', 760, 240, 0.1, 0.09, now + 0.02);
        break;
      case 'sfx:heavy_windup':
        this.sweep('triangle', 120, 210, 0.16, 0.1, now);
        break;
      case 'sfx:heavy_swing':
        this.noise(0.16, 0.16, now);
        this.sweep('sawtooth', 220, 58, 0.22, 0.18, now);
        break;
      case 'sfx:heavy_hit':
        this.sweep('square', 130, 38, 0.14, 0.22, now);
        this.noise(0.11, 0.18, now);
        break;
      case 'sfx:weapon_swap':
        this.sweep('triangle', 420, 680, 0.06, 0.1, now);
        this.sweep('sine', 680, 920, 0.06, 0.08, now + 0.04);
        break;
      case 'sfx:phase_vanish':
        this.sweep('sine', 520, 180, 0.14, 0.1, now);
        break;
      case 'sfx:phase_ring':
        this.sweep('sine', 340, 740, 0.22, 0.11, now);
        this.sweep('triangle', 510, 1020, 0.18, 0.08, now + 0.06);
        break;
      case 'sfx:phase_burst':
        this.noise(0.12, 0.14, now);
        this.sweep('sawtooth', 620, 140, 0.16, 0.14, now);
        break;
      // 2.2-A4c Lade-Mech (vorläufig; Sound-Rework folgt)
      case 'sfx:mech_step':
        this.sweep('sine', 70, 38, 0.18, 0.22, now);
        this.noise(0.06, 0.08, now);
        break;
      case 'sfx:mech_windup':
        this.sweep('sawtooth', 60, 140, 0.7, 0.08, now);
        this.sweep('triangle', 90, 220, 0.7, 0.06, now);
        break;
      case 'sfx:mech_charge':
        this.noise(0.22, 0.16, now);
        this.sweep('sawtooth', 160, 50, 0.3, 0.16, now);
        break;
      case 'sfx:mech_slam':
        this.sweep('square', 90, 30, 0.22, 0.24, now);
        this.noise(0.16, 0.2, now);
        break;
      case 'sfx:hit':
        this.sweep('square', 180, 55, 0.08, 0.16, now);
        this.noise(0.055, 0.12, now);
        break;
      case 'sfx:parry_perfect':
        this.sweep('triangle', 680, 1360, 0.14, 0.18, now);
        this.sweep('sine', 1020, 1780, 0.18, 0.14, now + 0.03);
        break;
      case 'sfx:block':
        this.sweep('triangle', 320, 180, 0.09, 0.14, now);
        break;
      case 'sfx:shield_up':
        this.sweep('sine', 260, 480, 0.07, 0.08, now);
        break;
      case 'sfx:dash':
        this.noise(0.09, 0.1, now);
        this.sweep('triangle', 220, 420, 0.09, 0.08, now);
        break;
      case 'sfx:telegraph':
        this.sweep('square', 440, 660, 0.08, 0.11, now);
        this.sweep('square', 660, 880, 0.07, 0.09, now + 0.08);
        break;
      case 'sfx:projectile':
        this.sweep('sawtooth', 340, 160, 0.1, 0.1, now);
        break;
      case 'sfx:relic_pickup':
        this.sweep('sine', 520, 780, 0.07, 0.12, now);
        this.sweep('sine', 780, 1040, 0.11, 0.12, now + 0.06);
        break;
      case 'sfx:crate_break':
        this.noise(0.11, 0.14, now);
        this.sweep('square', 150, 62, 0.11, 0.12, now);
        break;
      case 'sfx:enemy_death':
        this.sweep('sawtooth', 260, 52, 0.24, 0.16, now);
        this.noise(0.18, 0.12, now + 0.03);
        break;
      case 'sfx:stim':
        this.sweep('sine', 380, 760, 0.16, 0.12, now);
        this.sweep('triangle', 640, 1080, 0.14, 0.08, now + 0.08);
        break;
      case 'sfx:chest_open':
        this.sweep('triangle', 320, 480, 0.09, 0.12, now);
        this.sweep('sine', 520, 820, 0.11, 0.11, now + 0.07);
        this.sweep('sine', 820, 1180, 0.14, 0.1, now + 0.14);
        break;
      case 'sfx:hit_blocked':
        // metallisches Abprallen: kurzer heller Klick + abfallender Klang (Schild/Panzer, 0 Schaden)
        this.noise(0.04, 0.12, now);
        this.sweep('square', 1400, 900, 0.06, 0.1, now);
        this.sweep('triangle', 1900, 1300, 0.12, 0.07, now + 0.02);
        break;
      case 'sfx:shield_break':
        this.noise(0.16, 0.2, now);
        this.sweep('sawtooth', 420, 75, 0.22, 0.18, now);
        this.sweep('square', 220, 52, 0.18, 0.14, now + 0.04);
        break;
      case 'sfx:pit_fall':
        this.sweep('sine', 440, 72, 0.42, 0.14, now);
        this.sweep('triangle', 260, 48, 0.36, 0.1, now + 0.06);
        break;
      case 'sfx:ui_hover':
        this.sweep('triangle', 720, 840, 0.03, 0.035, now);
        break;
      case 'sfx:ui_toggle':
        this.sweep('triangle', 460, 620, 0.05, 0.08, now);
        break;
      case 'sfx:disintegrate':
        this.sweep('sine', 280, 960, 0.11, 0.12, now);
        this.noise(0.14, 0.15, now + 0.07);
        this.sweep('sawtooth', 720, 110, 0.18, 0.14, now + 0.08);
        this.sweep('triangle', 980, 1480, 0.09, 0.08, now + 0.17);
        break;
      case 'sfx:door_lock':
        this.sweep('square', 240, 95, 0.14, 0.12, now);
        this.noise(0.08, 0.1, now);
        break;
      case 'sfx:door_unlock':
        this.sweep('triangle', 320, 580, 0.1, 0.11, now);
        this.sweep('sine', 580, 880, 0.14, 0.11, now + 0.08);
        break;
      case 'sfx:door_enter':
        this.noise(0.08, 0.07, now);
        this.sweep('sine', 240, 380, 0.1, 0.08, now);
        break;
      case 'sfx:heal_spring':
        this.sweep('sine', 420, 840, 0.22, 0.12, now);
        this.sweep('triangle', 630, 1260, 0.24, 0.1, now + 0.09);
        this.sweep('sine', 840, 1520, 0.2, 0.08, now + 0.18);
        break;
      case 'sfx:secret_shimmer':
        this.sweep('sine', 1080, 1520, 0.14, 0.042, now);
        this.sweep('sine', 1360, 1920, 0.16, 0.034, now + 0.11);
        break;
      case 'sfx:secret_drop':
        this.sweep('sine', 640, 260, 0.22, 0.12, now);
        this.sweep('triangle', 480, 880, 0.18, 0.1, now + 0.12);
        break;
      case 'sfx:player_hit':
        this.sweep('sawtooth', 160, 48, 0.15, 0.18, now);
        this.noise(0.1, 0.14, now);
        break;
      default:
        break;
    }
  }

  private sweep(
    type: OscillatorType,
    startFreq: number,
    endFreq: number,
    duration: number,
    volume: number,
    startTime: number,
  ): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, startTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + duration);
    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.01);
  }

  private noise(duration: number, volume: number, startTime: number): void {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const length = Math.max(1, Math.floor(sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    }
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
    source.connect(gain);
    gain.connect(this.ctx.destination);
    source.start(startTime);
  }

  destroy(): void {
    this.unsubscribe?.();
    this.unsubscribe = null;
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
