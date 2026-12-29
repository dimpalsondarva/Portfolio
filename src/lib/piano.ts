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

export interface MelodyNote {
  freq: number;
  at: number;
  velocity?: number;
}

export function playMelody(notes: MelodyNote[]) {
  const audio = unlockAudio();
  if (!audio) return;
  const base = audio.currentTime + 0.05;
  for (const note of notes) {
    scheduleNote(audio, note.freq, base + note.at, note.velocity ?? 0.72);
  }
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
