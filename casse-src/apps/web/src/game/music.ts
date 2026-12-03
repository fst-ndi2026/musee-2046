// Lecteur de boucles 8 bits : tout est généré par le code (Web Audio), aucun fichier audio.
import { sharedAudio } from './sound';

type Step = number | null; // note MIDI ou silence
type Track = { bpm: number; wave: OscillatorType; lead: Step[]; bass: Step[] };

export const TRACKS: Track[] = [
  // Marteau-piqueur
  {
    bpm: 140,
    wave: 'square',
    lead: [69, null, 72, 69, 76, null, 74, 72, 69, null, 72, 74, 76, 79, 76, 74],
    bass: [45, null, 45, null, 48, null, 48, null, 43, null, 43, null, 45, null, 45, null],
  },
  // Grue de nuit
  {
    bpm: 84,
    wave: 'triangle',
    lead: [57, 60, 64, 67, 64, 60, 57, 60, 55, 59, 62, 67, 62, 59, 55, 59],
    bass: [45, null, null, null, 40, null, null, null, 43, null, null, null, 40, null, null, null],
  },
  // Pause café
  {
    bpm: 108,
    wave: 'square',
    lead: [72, null, 76, 79, 77, 76, 74, null, 72, 74, 76, 77, 79, null, 76, null],
    bass: [48, null, 55, null, 53, null, 50, null, 48, null, 55, null, 53, null, 55, null],
  },
];

export type MusicState = { playing: boolean; track: number; volume: number; detuned: boolean };

const midiToHz = (m: number) => 440 * 2 ** ((m - 69) / 12);

class MusicPlayer {
  private state: MusicState = { playing: false, track: 0, volume: 0.5, detuned: false };
  private listeners = new Set<() => void>();
  private timer = 0;
  private step = 0;
  private nextTime = 0;
  private master: GainNode | null = null;

  constructor() {
    // Éco-conception : la musique s'arrête quand l'onglet est caché.
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.hidden && this.state.playing) this.pause();
      });
    }
  }

  getState = (): MusicState => this.state;

  subscribe = (fn: () => void): (() => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };

  play(track = this.state.track): void {
    const ctx = sharedAudio();
    if (!ctx) return;
    if (!this.master) {
      this.master = ctx.createGain();
      this.master.connect(ctx.destination);
    }
    this.master.gain.value = this.state.volume * 0.25;
    this.set({ playing: true, track });
    this.step = 0;
    this.nextTime = ctx.currentTime + 0.05;
    window.clearInterval(this.timer);
    this.timer = window.setInterval(() => this.schedule(ctx), 25);
  }

  pause(): void {
    window.clearInterval(this.timer);
    this.timer = 0;
    this.set({ playing: false });
  }

  toggle(): void {
    if (this.state.playing) this.pause();
    else this.play();
  }

  setTrack(track: number): void {
    if (this.state.playing) this.play(track);
    else this.set({ track });
  }

  setVolume(volume: number): void {
    if (this.master) this.master.gain.value = volume * 0.25;
    this.set({ volume });
  }

  /** Platine cassée : chaque note part de travers. */
  setDetuned(detuned: boolean): void {
    this.set({ detuned });
  }

  private schedule(ctx: AudioContext): void {
    const track = TRACKS[this.state.track];
    const stepDur = 60 / track.bpm / 2;
    while (this.nextTime < ctx.currentTime + 0.12) {
      const i = this.step % track.lead.length;
      this.note(ctx, track.lead[i], this.nextTime, stepDur * 0.9, track.wave, 0.5);
      this.note(ctx, track.bass[i], this.nextTime, stepDur * 1.8, 'triangle', 0.8);
      this.nextTime += stepDur;
      this.step++;
    }
  }

  private note(ctx: AudioContext, midi: Step, t: number, dur: number, wave: OscillatorType, vol: number): void {
    if (midi === null || !this.master) return;
    const { detuned } = this.state;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const wobble = detuned ? 1 + (Math.random() - 0.5) * 0.14 : 1;
    osc.type = detuned ? 'sawtooth' : wave;
    osc.frequency.setValueAtTime(midiToHz(midi) * wobble, t);
    if (detuned) osc.frequency.linearRampToValueAtTime(midiToHz(midi) * wobble * 0.94, t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t);
    osc.stop(t + dur);
  }

  private set(patch: Partial<MusicState>): void {
    this.state = { ...this.state, ...patch };
    this.listeners.forEach((fn) => fn());
  }
}

export const music = new MusicPlayer();
