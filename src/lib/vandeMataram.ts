import { playMelody, type MelodyNote } from './piano';

const N = {
  G3: 196,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  G4: 392,
  A4: 440,
  C5: 523.25,
};

export const VANDE_MATARAM_LYRICS = [
  { at: 0, text: 'Vande Mataram, Vande Mataram' },
  { at: 3.6, text: 'Sujalam, sufalam, malayaja shitalam' },
  { at: 8.05, text: 'Shasyashyamalam, Mataram' },
  { at: 11.9, text: 'Vande Mataram, Vande Mataram' },
] as const;

export const VANDE_MATARAM_DURATION = 17.2;

// A soft piano setting of the opening lines of Vande Mataram.
const MELODY: MelodyNote[] = [
  // Vande Mataram, Vande Mataram
  { freq: N.G3, at: 0, velocity: 0.4 },
  { freq: N.G4, at: 0 },
  { freq: N.A4, at: 0.32 },
  { freq: N.G4, at: 0.52 },
  { freq: N.E4, at: 0.82 },
  { freq: N.D4, at: 1.05 },
  { freq: N.G4, at: 1.55 },
  { freq: N.A4, at: 1.87 },
  { freq: N.G4, at: 2.07 },
  { freq: N.E4, at: 2.37 },
  { freq: N.D4, at: 2.6, velocity: 0.64 },

  // Sujalam, sufalam, malayaja shitalam
  { freq: N.C4, at: 3.6, velocity: 0.38 },
  { freq: N.E4, at: 3.6 },
  { freq: N.G4, at: 3.95 },
  { freq: N.A4, at: 4.25 },
  { freq: N.G4, at: 4.55 },
  { freq: N.E4, at: 4.85 },
  { freq: N.D4, at: 5.15 },
  { freq: N.E4, at: 5.55 },
  { freq: N.G4, at: 5.85 },
  { freq: N.A4, at: 6.15 },
  { freq: N.C5, at: 6.45, velocity: 0.68 },
  { freq: N.A4, at: 6.75 },
  { freq: N.G4, at: 7.05 },
  { freq: N.E4, at: 7.35 },

  // Shasyashyamalam, Mataram
  { freq: N.G3, at: 8.05, velocity: 0.38 },
  { freq: N.E4, at: 8.05 },
  { freq: N.G4, at: 8.35 },
  { freq: N.A4, at: 8.65 },
  { freq: N.G4, at: 8.95 },
  { freq: N.E4, at: 9.25 },
  { freq: N.D4, at: 9.6 },
  { freq: N.C4, at: 9.95 },
  { freq: N.D4, at: 10.25 },
  { freq: N.E4, at: 10.5 },
  { freq: N.D4, at: 10.85, velocity: 0.62 },
  { freq: N.C4, at: 11.15, velocity: 0.52 },

  // Vande Mataram, Vande Mataram
  { freq: N.C4, at: 11.9, velocity: 0.38 },
  { freq: N.G3, at: 11.9, velocity: 0.34 },
  { freq: N.G4, at: 11.9 },
  { freq: N.A4, at: 12.22 },
  { freq: N.G4, at: 12.42 },
  { freq: N.E4, at: 12.72 },
  { freq: N.D4, at: 12.95 },
  { freq: N.G4, at: 13.45 },
  { freq: N.A4, at: 13.77 },
  { freq: N.G4, at: 13.97 },
  { freq: N.E4, at: 14.27 },
  { freq: N.C4, at: 14.5, velocity: 0.72 },
  { freq: N.C5, at: 14.5, velocity: 0.36 },
  { freq: N.G3, at: 14.5, velocity: 0.38 },
];

export function playVandeMataram() {
  playMelody(MELODY);
}
