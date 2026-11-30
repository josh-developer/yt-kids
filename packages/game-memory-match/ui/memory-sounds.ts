import type { Synth } from "@repo/game-kit";

/** Memory Match's sounds: short and soft, so a whole game never grates. */
export const memorySounds = {
  /** A light "flip" — a quick upward blip. */
  flip(synth: Synth) {
    synth.play([
      { frequency: 620, glideTo: 940, length: 0.09, type: "triangle", volume: 0.09 },
    ]);
  },

  /** A happy two-note "ding-ding" for a found pair. */
  match(synth: Synth) {
    synth.play([
      { frequency: 1318.5, length: 0.35, volume: 0.14 },
      { frequency: 1760, at: 0.1, length: 0.45, volume: 0.14 },
    ]);
  },

  /** A gentle falling "boop-boop": not this one, try again. */
  mismatch(synth: Synth) {
    synth.play([
      { frequency: 330, length: 0.18, type: "triangle", volume: 0.08 },
      { frequency: 262, at: 0.14, length: 0.24, type: "triangle", volume: 0.08 },
    ]);
  },

  /** A little fanfare when every pair is found. */
  win(synth: Synth) {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    synth.play([
      ...notes.map((frequency, index) => ({
        frequency,
        at: index * 0.11,
        length: 0.3,
        volume: 0.14,
      })),
      { frequency: 1046.5, at: 0.48, length: 0.9, volume: 0.12 },
      { frequency: 1318.5, at: 0.48, length: 0.9, volume: 0.09 },
    ]);
  },
};
