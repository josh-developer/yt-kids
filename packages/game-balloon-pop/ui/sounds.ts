import type { Synth } from "@repo/game-kit";
import type { BalloonColor } from "../model/balloon-game";

/** Each colour pops on its own note of a C major scale. */
const NOTE: Record<BalloonColor, number> = {
  red: 523.25,
  orange: 587.33,
  yellow: 659.25,
  green: 698.46,
  blue: 783.99,
  purple: 880,
  pink: 987.77,
};

/** Balloon Pop's sounds, played through the shared synth. */
export const balloonSounds = {
  /** A snappy "pop", then a bright little note for the colour. */
  pop(synth: Synth, color: BalloonColor) {
    synth.play([
      { frequency: 1400, glideTo: 180, length: 0.07, type: "square", volume: 0.08 },
      { frequency: NOTE[color], at: 0.03, length: 0.28, type: "triangle", volume: 0.16 },
      { frequency: NOTE[color] * 2, at: 0.07, length: 0.22, volume: 0.07 },
    ]);
  },

  /** A soft falling "whoo" as a balloon gets away: a nudge, not a scold. */
  escaped(synth: Synth) {
    synth.play([{ frequency: 440, glideTo: 260, length: 0.35, type: "triangle", volume: 0.09 }]);
  },

  /** The last ten seconds: a quiet tick each second. */
  tick(synth: Synth, seconds: number) {
    synth.play([{ frequency: seconds <= 3 ? 880 : 660, length: 0.12, volume: 0.06 }]);
  },

  /** Survived the round: a happy fanfare. */
  won(synth: Synth) {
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

  /** Out of health: a gentle "aww", never scary. */
  lost(synth: Synth) {
    synth.play([
      { frequency: 392, type: "triangle", length: 0.4, volume: 0.11 },
      { frequency: 349.2, at: 0.25, type: "triangle", length: 0.4, volume: 0.11 },
      { frequency: 293.7, at: 0.5, type: "triangle", length: 0.7, volume: 0.11 },
    ]);
  },
};
