import type { BaseGameLabels } from "@repo/game-kit";

export interface HowManyLabels extends BaseGameLabels {
  /** The question above the animals. */
  question: string;
  /** A nudge under the question: tapping an animal counts it. */
  hint: string;
  /** Shown when the right number is tapped. */
  great: string;
  /** Names the star counter for screen readers. */
  stars: string;
  soundOn: string;
  soundOff: string;
}
