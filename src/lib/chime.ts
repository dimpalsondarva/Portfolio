let ctx: AudioContext | null = null;
let bus: GainNode | null = null;

const KEY_NOTES = [293.66, 329.63, 392.0, 440.0, 523.25, 587.33];
const BAR_NOTES = [220.0, 246.94, 293.66, 329.63, 392.0, 440.0, 523.25];

function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!ctx) {
    try {
      ctx = new Ctor();
      bus = ctx.createGain();
      bus.gain.value = 0.9;
      bus.connect(ctx.destination);
    } catch {
      ctx = null;
      bus = null;
      return null;
    }
  }
  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }
  return ctx;
}

interface ChimeOptions {
  pitch: number;
  level?: number;
  delay?: number;
  decay?: number;
  bright?: number;
}

/** A small, soft glass chime built from a few decaying sine partials. */
export function playChime({ pitch, level = 1, delay = 0, decay = 0.5, bright = 1 }: ChimeOptions) {
  const c = audio();
  if (!c || !bus) return;
  const start = c.currentTime + delay;
  const voiceBus = c.createGain();
  voiceBus.gain.value = level * 0.085;
  voiceBus.connect(bus);

  const partials: Array<[number, number, number]> = [
    [1, 1, 1],
    [2.01, 0.22 * bright, 0.72],
    [3.02, 0.09 * bright, 0.55],
    [4.97, 0.035 * bright, 0.4],
  ];

  for (const [ratio, amp, life] of partials) {
    const osc = c.createOscillator();
    osc.type = 'sine';
    const target = pitch * ratio;
    osc.frequency.setValueAtTime(target * 1.012, start);
    osc.frequency.exponentialRampToValueAtTime(target, start + 0.045);

    const gain = c.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, amp), start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + decay * life);

    osc.connect(gain).connect(voiceBus);
    osc.start(start);
    osc.stop(start + decay * life + 0.05);
  }
}

export function playKeyChime(index: number, level = 1, delay = 0) {
  const pitch = KEY_NOTES[((index % KEY_NOTES.length) + KEY_NOTES.length) % KEY_NOTES.length];
  playChime({ pitch, level, delay, decay: 0.46, bright: 0.9 });
}

export function playBarChime(index: number, level = 0.8, delay = 0) {
  const pitch = BAR_NOTES[((index % BAR_NOTES.length) + BAR_NOTES.length) % BAR_NOTES.length];
  playChime({ pitch, level, delay, decay: 0.56, bright: 0.6 });
}

/** Fallback sequencing when the WebGL scene isn't running: one chime per key. */
export function playJumpChimes(count: number) {
  for (let i = 0; i < count; i += 1) {
    playKeyChime(i, 0.62, i * 0.075);
  }
}
