const KEY_NOTES: Record<string, number> = {
  d: 261.63, // C4
  i: 293.66, // D4
  m: 329.63, // E4
  p: 392, // G4
  a: 440, // A4
  l: 523.25, // C5
};

const KEY_ORDER = ['d', 'i', 'm', 'p', 'a', 'l'];

type AudioWindow = Window & { webkitAudioContext?: typeof AudioContext };

let audioContext: AudioContext | null = null;
let masterGain: GainNode | null = null;
let noiseBuffer: AudioBuffer | null = null;

function getAudio(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (audioContext) return audioContext;

  const AudioCtor = window.AudioContext ?? (window as AudioWindow).webkitAudioContext;
  if (!AudioCtor) return null;

  audioContext = new AudioCtor();
  masterGain = audioContext.createGain();
  masterGain.gain.value = 0.85;

  const compressor = audioContext.createDynamicsCompressor();
  compressor.threshold.value = -18;
  compressor.knee.value = 18;
  compressor.ratio.value = 4;
  compressor.attack.value = 0.003;
  compressor.release.value = 0.22;

  masterGain.connect(compressor);
  compressor.connect(audioContext.destination);
  return audioContext;
}

function unlockAudio(): AudioContext | null {
  const audio = getAudio();
  if (!audio) return null;
  if (audio.state === 'suspended') void audio.resume();
  return audio;
}

function getNoiseBuffer(audio: AudioContext): AudioBuffer {
  if (noiseBuffer) return noiseBuffer;
  const length = Math.floor(audio.sampleRate * 0.045);
  noiseBuffer = audio.createBuffer(1, length, audio.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  }
  return noiseBuffer;
}

function scheduleNote(audio: AudioContext, freq: number, when: number, velocity: number) {
  if (!masterGain) return;

  const decay = Math.max(1.15, 2.6 - Math.log2(Math.max(freq, 80) / 110) * 0.38);

  const filter = audio.createBiquadFilter();
  filter.type = 'lowpass';
  filter.Q.value = 0.6;
  filter.frequency.setValueAtTime(Math.min(9000, Math.max(2600, freq * 12)), when);
  filter.frequency.exponentialRampToValueAtTime(Math.max(700, freq * 3.2), when + 0.5);
  filter.connect(masterGain);

  const partials: { ratio: number; gain: number; type: OscillatorType; detune: number }[] = [
    { ratio: 1, gain: 0.72, type: 'sine', detune: 0 },
    { ratio: 1, gain: 0.18, type: 'sine', detune: 4 },
    { ratio: 2.001, gain: 0.26, type: 'sine', detune: 0 },
    { ratio: 3.004, gain: 0.12, type: 'triangle', detune: 0 },
    { ratio: 4.009, gain: 0.07, type: 'sine', detune: 0 },
    { ratio: 5.015, gain: 0.04, type: 'sine', detune: 0 },
  ];

  for (const partial of partials) {
    const osc = audio.createOscillator();
    osc.type = partial.type;
    osc.frequency.setValueAtTime(freq * partial.ratio, when);
    osc.detune.setValueAtTime(partial.detune, when);

    const envelope = audio.createGain();
    const peak = partial.gain * velocity * 0.22;
    envelope.gain.setValueAtTime(0, when);
    envelope.gain.linearRampToValueAtTime(peak, when + 0.006);
    envelope.gain.exponentialRampToValueAtTime(
      0.0001,
      when + decay * (partial.ratio > 3 ? 0.6 : 1),
    );

    osc.connect(envelope);
    envelope.connect(filter);
    osc.start(when);
    osc.stop(when + decay + 0.08);
  }

  // Short hammer thump so the attack feels like a piano key rather than a pure tone.
  const hammer = audio.createBufferSource();
  hammer.buffer = getNoiseBuffer(audio);
  const hammerFilter = audio.createBiquadFilter();
  hammerFilter.type = 'bandpass';
  hammerFilter.frequency.value = Math.min(3600, Math.max(900, freq * 3.5));
  hammerFilter.Q.value = 0.8;
  const hammerGain = audio.createGain();
  hammerGain.gain.setValueAtTime(velocity * 0.06, when);
  hammerGain.gain.exponentialRampToValueAtTime(0.0001, when + 0.05);
  hammer.connect(hammerFilter);
  hammerFilter.connect(hammerGain);
  hammerGain.connect(masterGain);
  hammer.start(when);
  hammer.stop(when + 0.06);
}

export function playKeyNote(letter: string) {
  const audio = unlockAudio();
  if (!audio) return;
  const freq = KEY_NOTES[letter.toLowerCase()];
  if (!freq) return;
  scheduleNote(audio, freq, audio.currentTime + 0.006, 0.85);
}

export function playKeyboardRun() {
  const audio = unlockAudio();
  if (!audio) return;
  const base = audio.currentTime + 0.01;
  KEY_ORDER.forEach((letter, index) => {
    const freq = KEY_NOTES[letter];
    if (freq) scheduleNote(audio, freq, base + index * 0.055, 0.7);
  });
}

// ---------------------------------------------------------------------------
// Smooth ambient loop for the space bar: warm pads, soft electric-piano notes
// and a quiet bass. Everything is synthesized with the Web Audio API.
// ---------------------------------------------------------------------------

const CHORD_LENGTH = 4; // seconds
const LOOP_LENGTH = 16; // four chords
const ARP_OFFSETS = [0.5, 1, 1.5, 2, 2.5, 3, 3.5];

interface Chord {
  bass: number;
  pad: number[];
  arp: number[];
}

const CHORDS: Chord[] = [
  {
    // Fmaj9
    bass: 87.31,
    pad: [220, 261.63, 329.63, 392],
    arp: [440, 523.25, 659.25, 783.99, 659.25, 523.25, 440],
  },
  {
    // Cmaj7
    bass: 130.81,
    pad: [196, 246.94, 329.63, 392],
    arp: [392, 493.88, 659.25, 783.99, 659.25, 493.88, 392],
  },
  {
    // Dm9
    bass: 146.83,
    pad: [174.61, 220, 261.63, 329.63],
    arp: [440, 523.25, 659.25, 698.46, 659.25, 523.25, 440],
  },
  {
    // G6/9
    bass: 98,
    pad: [246.94, 293.66, 329.63, 440],
    arp: [392, 493.88, 587.33, 659.25, 587.33, 493.88, 392],
  },
];

interface AmbientSession {
  audio: AudioContext;
  bus: GainNode;
  timer: number;
  nextCycleAt: number;
}

let ambient: AmbientSession | null = null;

function schedulePad(audio: AudioContext, dest: AudioNode, freq: number, when: number, gain: number) {
  const filter = audio.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(720, when);
  filter.Q.value = 0.4;
  filter.connect(dest);

  const envelope = audio.createGain();
  envelope.gain.setValueAtTime(0, when);
  envelope.gain.linearRampToValueAtTime(gain, when + 1.4);
  envelope.gain.setValueAtTime(gain, when + 2.4);
  envelope.gain.exponentialRampToValueAtTime(0.0001, when + 5.6);
  envelope.connect(filter);

  const layers: [OscillatorType, number, number][] = [
    ['sine', 0, 1],
    ['triangle', 5, 0.24],
  ];
  for (const [type, detune, level] of layers) {
    const osc = audio.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, when);
    osc.detune.setValueAtTime(detune, when);
    const levelGain = audio.createGain();
    levelGain.gain.value = level;
    osc.connect(levelGain);
    levelGain.connect(envelope);
    osc.start(when);
    osc.stop(when + 5.8);
  }
}

function scheduleBell(audio: AudioContext, dest: AudioNode, freq: number, when: number, gain: number) {
  const filter = audio.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(2600, when);
  filter.frequency.exponentialRampToValueAtTime(900, when + 1.8);
  filter.Q.value = 0.5;
  filter.connect(dest);

  const envelope = audio.createGain();
  envelope.gain.setValueAtTime(0, when);
  envelope.gain.linearRampToValueAtTime(gain, when + 0.02);
  envelope.gain.exponentialRampToValueAtTime(0.0001, when + 2.6);
  envelope.connect(filter);

  const partials: [number, number][] = [
    [1, 1],
    [2, 0.22],
    [3, 0.06],
  ];
  for (const [ratio, level] of partials) {
    const osc = audio.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * ratio, when);
    const levelGain = audio.createGain();
    levelGain.gain.value = level;
    osc.connect(levelGain);
    levelGain.connect(envelope);
    osc.start(when);
    osc.stop(when + 2.7);
  }
}

function scheduleBass(audio: AudioContext, dest: AudioNode, freq: number, when: number, gain: number) {
  const osc = audio.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, when);
  const envelope = audio.createGain();
  envelope.gain.setValueAtTime(0, when);
  envelope.gain.linearRampToValueAtTime(gain, when + 0.35);
  envelope.gain.exponentialRampToValueAtTime(0.0001, when + 3.8);
  osc.connect(envelope);
  envelope.connect(dest);
  osc.start(when);
  osc.stop(when + 3.9);
}

function scheduleAmbientCycle(audio: AudioContext, bus: GainNode, startAt: number) {
  CHORDS.forEach((chord, index) => {
    const at = startAt + index * CHORD_LENGTH;
    scheduleBass(audio, bus, chord.bass, at, 0.14);
    chord.pad.forEach((freq) => schedulePad(audio, bus, freq, at, 0.028));
    chord.arp.forEach((freq, step) => {
      scheduleBell(audio, bus, freq, at + ARP_OFFSETS[step], step === 0 ? 0.13 : 0.09);
    });
  });
}

function startAmbientLoop(): boolean {
  const audio = unlockAudio();
  if (!audio || !masterGain) return false;

  const bus = audio.createGain();
  const now = audio.currentTime;
  bus.gain.setValueAtTime(0, now);
  bus.gain.linearRampToValueAtTime(1, now + 1.2);
  bus.connect(masterGain);

  const session: AmbientSession = {
    audio,
    bus,
    timer: 0,
    nextCycleAt: now + 0.12,
  };

  const tick = () => {
    if (ambient !== session) return;
    while (session.nextCycleAt < session.audio.currentTime + 3) {
      scheduleAmbientCycle(session.audio, session.bus, session.nextCycleAt);
      session.nextCycleAt += LOOP_LENGTH;
    }
  };

  tick();
  session.timer = window.setInterval(tick, 1000);
  ambient = session;
  return true;
}

function stopAmbientLoop() {
  const session = ambient;
  if (!session) return;
  ambient = null;
  window.clearInterval(session.timer);

  const now = session.audio.currentTime;
  session.bus.gain.cancelScheduledValues(now);
  session.bus.gain.setValueAtTime(session.bus.gain.value, now);
  session.bus.gain.linearRampToValueAtTime(0, now + 0.45);
  window.setTimeout(() => {
    try {
      session.bus.disconnect();
    } catch {
      // already disconnected
    }
  }, 600);
}

export function toggleSmoothMusic(): boolean {
  if (ambient) {
    stopAmbientLoop();
    return false;
  }
  return startAmbientLoop();
}

export function stopSmoothMusic() {
  stopAmbientLoop();
}
