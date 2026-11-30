import type { BaseGameLabels } from "@repo/game-kit";

export interface CatchTheMoonLabels extends BaseGameLabels {
  /** Screen-reader names, one per sky friend: the play area shows no text. */
  moon: string;
  sun: string;
  star: string;
  cloud: string;
  earth: string;
  ringedPlanet: string;
  redPlanet: string;
  icePlanet: string;
  comet: string;
  /** Screen-reader name of the collection of caught friends. */
  collection: string;
  playAgain: string;
  soundOn: string;
  soundOff: string;
}
