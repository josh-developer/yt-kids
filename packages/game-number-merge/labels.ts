import type { BaseGameLabels } from "@repo/game-kit";

export interface NumberMergeLabels extends BaseGameLabels {
  score: string;
  best: string;
  newGame: string;
  gameOver: string;
  tryAgain: string;
  youWin: string;
  keepPlaying: string;
  howToPlay: string;
}
