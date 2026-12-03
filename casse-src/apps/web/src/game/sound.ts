// Sons générés par le code (Web Audio) : aucun fichier audio à télécharger.

const KEY = 'casse-site:muted';
let ctx: AudioContext | null = null;
let muted = (() => {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
})();

/** Contexte audio partagé (bruitages et musique), créé au premier geste de l'utilisateur. */
export function sharedAudio(): AudioContext | null {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function audio(): AudioContext | null {
  return muted ? null : sharedAudio();
}

function tone(freq: number, dur: number, type: OscillatorType = 'square', vol = 0.04, slideTo?: number) {
  const a = audio();
  if (!a) return;
  const t = a.currentTime;
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(a.destination);
  osc.start(t);
  osc.stop(t + dur);
}

function crunch() {
  const a = audio();
  if (!a) return;
  const len = Math.floor(a.sampleRate * 0.12);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = a.createBufferSource();
  const gain = a.createGain();
  gain.gain.value = 0.08;
  src.buffer = buf;
  src.connect(gain).connect(a.destination);
  src.start();
}

export const sfx = {
  paddle: () => tone(180, 0.08, 'square', 0.03),
  wall: () => tone(320, 0.04, 'triangle', 0.02),
  crack: (hpLeft: number) => tone(520 + hpLeft * 120, 0.07, 'square', 0.035),
  smash: () => {
    crunch();
    tone(660, 0.12, 'square', 0.03, 220);
  },
  catch: () => tone(880, 0.09, 'sine', 0.05, 1320),
  repair: () => tone(300, 0.18, 'sine', 0.05, 900),
  lose: () => tone(330, 0.5, 'sawtooth', 0.04, 80),
  win: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.18, 'square', 0.04), i * 110)),
  isMuted: () => muted,
  setMuted(value: boolean) {
    muted = value;
    try {
      localStorage.setItem(KEY, value ? '1' : '0');
    } catch {
      /* stockage indisponible : la préférence ne sera pas retenue */
    }
  },
};
