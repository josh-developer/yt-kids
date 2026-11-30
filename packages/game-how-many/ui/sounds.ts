import type { Synth } from "@repo/game-kit";

/** One rising note per number, so counting up sounds like climbing stairs. */
const STEPS = [523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77, 1046.5, 1174.66];

function step(n: number) {
  return STEPS[Math.min(STEPS.length, Math.max(1, n)) - 1] ?? 523.25;
}

/** How Many?'s sounds, played through the shared synth. */
export const howManySounds = {
  /** Tapping an animal: a soft "boop" on that number's note. */
  count(synth: Synth, n: number) {
    synth.play([
      { frequency: step(n), length: 0.22, type: "triangle", volume: 0.15 },
      { frequency: step(n) * 2, at: 0.02, length: 0.14, volume: 0.05 },
    ]);
  },

  /** The right number: a cheer, then every animal counted again, one by one. */
  correct(synth: Synth, count: number, gapSeconds: number) {
    synth.play([
      { frequency: 659.25, length: 0.16, volume: 0.14 },
      { frequency: 783.99, at: 0.1, length: 0.16, volume: 0.14 },
      { frequency: 1046.5, at: 0.2, length: 0.4, volume: 0.14 },
      ...Array.from({ length: count }, (_, index) => ({
        frequency: step(index + 1),
        at: 0.55 + index * gapSeconds,
        length: 0.2,
        type: "triangle" as const,
        volume: 0.13,
      })),
    ]);
  },

  /** A wrong number: a gentle, low "hmm?", never a buzzer. */
  wrong(synth: Synth) {
    synth.play([
      { frequency: 330, glideTo: 290, length: 0.25, type: "triangle", volume: 0.1 },
    ]);
  },
};
