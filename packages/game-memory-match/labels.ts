import type { BaseGameLabels } from "@repo/game-kit";

export interface MemoryMatchLabels extends BaseGameLabels {
  moves: string;
  best: string;
  newGame: string;
  easy: string;
  medium: string;
  hard: string;
  size: string;
  youWin: string;
  playAgain: string;
  /** Screen-reader name of a face-down card. */
  hiddenCard: string;
  howToPlay: string;
  soundOn: string;
  soundOff: string;
}
