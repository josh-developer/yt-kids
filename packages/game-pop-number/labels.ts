import type { BaseGameLabels } from "@repo/game-kit";

export interface PopNumberLabels extends BaseGameLabels {
  /** Above the balloon to pop next, e.g. "Pop" 3. */
  next: string;
  /** The numbers-or-letters switch, and its two choices. */
  modeTitle: string;
  numbers: string;
  letters: string;
  /** The congratulations card after the whole sequence, in order. */
  wonTitle: string;
  wonNumbers: string;
  wonLetters: string;
  playAgain: string;
  soundOn: string;
  soundOff: string;
}
