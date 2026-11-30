import type { Synth } from "@repo/game-kit";

/** One rising note per balloon, so popping in order climbs a scale. */
const STEPS = [
  523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77, 1046.5, 1174.66, 1318.51,
];

/** The note for the balloon at sequence `index`; letters climb ten at a time. */
function step(index: number) {
  return STEPS[Math.max(0, index) % STEPS.length] ?? 523.25;
}

/** Pop the Number's sounds, played through the shared synth. */
export const popNumberSounds = {
  /** A snappy "pop", then that balloon's note. */
  pop(synth: Synth, index: number) {
    synth.play([
      { frequency: 1400, glideTo: 180, length: 0.07, type: "square", volume: 0.08 },
      { frequency: step(index), at: 0.03, length: 0.28, type: "triangle", volume: 0.16 },
      { frequency: step(index) * 2, at: 0.07, length: 0.22, volume: 0.07 },
    ]);
  },

  /** Not that one yet: a gentle, low "hmm?", never a buzzer. */
  wrong(synth: Synth) {
    synth.play([
      { frequency: 330, glideTo: 290, length: 0.25, type: "triangle", volume: 0.1 },
    ]);
  },

  /** All ten in order: a happy fanfare. */
  won(synth: Synth) {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    synth.play([
      ...notes.map((frequency, index) => ({
        frequency,
        at: 0.3 + index * 0.12,
        length: 0.32,
        volume: 0.15,
      })),
      { frequency: 1046.5, at: 0.82, length: 1.1, volume: 0.13 },
      { frequency: 1318.5, at: 0.82, length: 1.1, volume: 0.1 },
      { frequency: 1568, at: 0.82, length: 1.1, volume: 0.08 },
    ]);
  },
};
