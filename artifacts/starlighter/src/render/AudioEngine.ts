import type { EventBus } from '../core/EventBus.ts';
import sfxData from '../../data/sfx.json';

/** 2.2-S Sound-Rework: Sample-Töne (assets/prod/audio/<key>.wav, `ready` in data/sfx.json) mit Tonhöhen-Streuung und
 *  Stimmen-Grenze je Ton; alles über einen Master-Bus mit Kompressor (gleichmäßige Lautheit, nichts übersteuert).
 *  Töne ohne Datei spielen weiter den alten Synth-Ton (Fallback), bis der Nutzer auf der Vorhörseite einen auswählt. */
interface SfxDef { gain: number; pitchJitter: number; maxVoices: number; ready?: boolean; files?: number; loop?: boolean; reverb?: number; gainJitter?: number }
/** Übergang: neue Schlüssel ohne Datei -> passender alter Synth-Ton (alias in sfx.json gilt umgekehrt). */
const SYNTH_FALLBACK: Record<string, string> = {
  crawler_telegraph: 'telegraph', crawler_attack: 'dash', crawler_hurt: 'hit', crawler_death: 'enemy_death',
  spider_telegraph: 'telegraph', spider_lunge: 'dash', spider_hurt: 'hit', spider_death: 'enemy_death', spider_stuck: 'hit_blocked',
  mech_hurt: 'heavy_hit', mech_death: 'enemy_death', rail_telegraph: 'telegraph', blade_swing: 'slash', blade_finisher: 'slash_heavy',
  blade_hit: 'hit', greatsword_windup: 'heavy_windup', greatsword_swing: 'heavy_swing', greatsword_hit: 'heavy_hit',
};
const MASTER_GAIN = 0.9; // Gesamtpegel einer Kampfszene ≈ −24 LUFS (Referenz-Gameplay mit Musik: −21 LUFS)

/** Kleiner Stationsraum (Metallwände, ~0,45 s): dunkles, abklingendes Rauschen mit ein paar frühen Reflexionen. */
function makeRoomIr(ctx: BaseAudioContext): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * 0.45);
  const ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / ctx.sampleRate;
      lp += 0.18 * ((Math.random() * 2 - 1) - lp); // Tiefpass: dumpfe Wände
      d[i] = lp * Math.exp(-t / 0.11) * 2.2;
    }
    for (const [ms, a] of [[7, 0.5], [13, 0.35], [21, 0.25], [29, 0.18]] as const) {
      const k = Math.floor((ms + ch * 1.7) * ctx.sampleRate / 1000);
      if (k < len) d[k] += ch ? -a : a;
    }
    // auf Energie 1 normieren (Hall so laut wie das Signal, Anteil regeln Send + wet) – unabhängig von der Abtastrate
    let e = 0;
    for (let i = 0; i < len; i++) e += d[i]! * d[i]!;
    const k = 1 / Math.sqrt(e || 1);
    for (let i = 0; i < len; i++) d[i] = d[i]! * k;
  }
  return ir;
}

const SFX = sfxData as unknown as { alias: Record<string, string>; sounds: Record<string, SfxDef> };

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private buffers = new Map<string, AudioBuffer[]>();
  private lastFile = new Map<string, number>();
  private reverbIn: GainNode | null = null;
  private ambience: AudioBufferSourceNode | null = null;
  private voices = new Map<string, number>();
  private lastStart = new Map<string, number>();
  private loading = false;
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
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(this.muted ? 0 : MASTER_GAIN, this.ctx.currentTime, 0.05);
    return this.muted;
  }

  unlock(): void {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        // 4. Runde (Referenz-Analyse Moonlighter): leiser Gesamtpegel, dunkler Master (kaum Energie über 6 kHz),
        // alle Töne im selben kleinen Stationsraum (gemeinsamer Hall) -> wirken eingebettet statt „aufgeklebt“.
        const ctx = this.ctx;
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -18;
        comp.knee.value = 12;
        comp.ratio.value = 3;
        comp.attack.value = 0.006;
        comp.release.value = 0.25;
        const tone = ctx.createBiquadFilter();
        tone.type = 'lowpass';
        tone.frequency.value = 6500;
        tone.Q.value = 0.5;
        this.master = ctx.createGain();
        this.master.gain.value = MASTER_GAIN;
        this.master.connect(tone);
        tone.connect(comp);
        comp.connect(ctx.destination);
        const verb = ctx.createConvolver();
        verb.normalize = false;
        verb.buffer = makeRoomIr(ctx);
        this.reverbIn = ctx.createGain();
        this.reverbIn.gain.value = 1;
        const wet = ctx.createGain();
        wet.gain.value = 0.55;
        this.reverbIn.connect(verb);
        verb.connect(wet);
        wet.connect(this.master);
        this.loadSamples();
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
    const raw = name.startsWith('sfx:') ? name.slice(4) : name;
    const key = SFX.alias[raw] ?? raw;
    if (this.playSample(key, now)) return;
    const fb = SYNTH_FALLBACK[raw];
    this.synth(fb ? `sfx:${fb}` : name, now);
  }

  private loadSamples(): void {
    if (this.loading || !this.ctx) return;
    this.loading = true;
    const base = (import.meta.env?.BASE_URL ?? '/').replace(/\/?$/, '/');
    for (const [key, def] of Object.entries(SFX.sounds)) {
      if (!def.ready) continue;
      const names = def.files ? Array.from({ length: def.files }, (_, i) => `${key}_${i}`) : [key];
      void Promise.all(
        names.map((n) =>
          fetch(`${base}assets/prod/audio/${n}.wav`)
            .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
            .then((b) => this.ctx!.decodeAudioData(b)),
        ),
      )
        .then((bufs) => {
          this.buffers.set(key, bufs);
          if (def.loop) this.startLoop(key);
        })
        .catch(() => undefined);
    }
  }

  /** Raum-Atmo: läuft leise als Schleife unter allem (Effekte liegen nur wenige dB darüber, wie in der Referenz). */
  private startLoop(key: string): void {
    const buf = this.buffers.get(key)?.[0];
    const def = SFX.sounds[key];
    if (!buf || !def || !this.ctx || !this.master || this.ambience) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, this.ctx.currentTime);
    g.gain.linearRampToValueAtTime(def.gain, this.ctx.currentTime + 2.5);
    src.connect(g);
    g.connect(this.master);
    src.start();
    this.ambience = src;
  }

  private playSample(key: string, now: number): boolean {
    const bufs = this.buffers.get(key);
    const def = SFX.sounds[key];
    if (!bufs || !bufs.length || !def || def.loop || !this.ctx || !this.master) return false;
    // gleicher Ton binnen 35 ms (z. B. Mehrfachtreffer) -> nur einmal; Stimmen-Grenze je Ton
    if (now - (this.lastStart.get(key) ?? -1) < 0.035) return true;
    if ((this.voices.get(key) ?? 0) >= def.maxVoices) return true;
    // mehrere Fassungen (Schritte): zufällig, aber nie zweimal dieselbe hintereinander
    let idx = Math.floor(Math.random() * bufs.length);
    if (bufs.length > 1 && idx === this.lastFile.get(key)) idx = (idx + 1) % bufs.length;
    this.lastFile.set(key, idx);
    const buf = bufs[idx]!;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = 1 + (Math.random() * 2 - 1) * def.pitchJitter;
    const g = this.ctx.createGain();
    g.gain.value = def.gain * (1 + (Math.random() * 2 - 1) * (def.gainJitter ?? 0));
    src.connect(g);
    g.connect(this.master);
    if (this.reverbIn) {
      const send = this.ctx.createGain();
      send.gain.value = def.reverb ?? 0.22;
      g.connect(send);
      send.connect(this.reverbIn);
    }
    this.voices.set(key, (this.voices.get(key) ?? 0) + 1);
    this.lastStart.set(key, now);
    src.onended = () => this.voices.set(key, Math.max(0, (this.voices.get(key) ?? 1) - 1));
    src.start(now);
    return true;
  }

  private synth(name: string, now: number): void {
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
    gain.connect(this.master ?? this.ctx.destination);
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
    gain.connect(this.master ?? this.ctx.destination);
    source.start(startTime);
  }

  destroy(): void {
    this.unsubscribe?.();
    this.ambience?.stop();
    this.ambience = null;
    this.unsubscribe = null;
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
