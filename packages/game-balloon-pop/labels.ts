import type { BaseGameLabels } from "@repo/game-kit";

export interface BalloonPopLabels extends BaseGameLabels {
  /** Names the health meter for screen readers. */
  health: string;
  /** Names the clock for screen readers. */
  timeLeft: string;
  /** The heading after surviving the whole round. */
  wonTitle: string;
  wonText: string;
  /** The heading after every bit of health is gone. */
  lostTitle: string;
  lostText: string;
  playAgain: string;
  /** The pause button, and the pause screen's heading and buttons. */
  pause: string;
  paused: string;
  resume: string;
  restart: string;
  /** The speed picker before a round, and on the end card. */
  speedTitle: string;
  slow: string;
  medium: string;
  fast: string;
  soundOn: string;
  soundOff: string;
}
