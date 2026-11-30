import type { Synth } from "@repo/game-kit";

/** C5, E5, G5: a rising major triad, friendly rather than alarming. */
const COUNTDOWN_PITCH: Record<number, number> = {
  3: 523.25,
  2: 659.25,
  1: 783.99,
};

/** The moon's sounds, played through the shared synth. */
export const moonSounds = {
  /** A bright rising sparkle. */
  caught(synth: Synth, pitch = 1) {
    synth.play(
      [1046.5, 1318.5, 1568, 2093].map((frequency, index) => ({
        frequency: frequency * pitch,
        at: index * 0.075,
        volume: 0.18,
      })),
    );
  },

  /**
   * A soft "boop" per countdown number, a step higher as time runs out.
   * Quiet, so it never drowns the catch.
   */
  countdown(synth: Synth, seconds: number) {
    const frequency = COUNTDOWN_PITCH[seconds];
    if (frequency) {
      synth.play([{ frequency, length: 0.22, volume: 0.12 }]);
    }
  },

  /** The whole collection on screen: a happy little fanfare. */
  fanfare(synth: Synth) {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    synth.play([
      ...notes.map((frequency, index) => ({
        frequency,
        at: index * 0.12,
        length: 0.32,
        volume: 0.15,
      })),
      { frequency: 1046.5, at: 0.52, length: 1.1, volume: 0.13 },
      { frequency: 1318.5, at: 0.52, length: 1.1, volume: 0.1 },
      { frequency: 1568, at: 0.52, length: 1.1, volume: 0.08 },
    ]);
  },

  /** Everyone bursting into stars: a twinkling cascade. */
  farewell(synth: Synth) {
    const notes = [2093, 1760, 1568, 1318.5, 1174.7, 1046.5, 1318.5, 1568, 2093];
    synth.play(
      notes.map((frequency, index) => ({
        frequency,
        at: index * 0.08,
        length: 0.4,
        volume: 0.1,
      })),
    );
  },

  /** A gentle falling "aww" — sad, never scary. */
  missed(synth: Synth) {
    synth.play([
      { frequency: 392, type: "triangle", volume: 0.1 },
      { frequency: 329.6, at: 0.22, type: "triangle", volume: 0.1 },
    ]);
  },
};
