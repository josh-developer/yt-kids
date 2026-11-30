import { useEffect, useMemo, useRef, useState } from "react";
import { GameStore, SoundToggle, useSound, type GameProps } from "@repo/game-kit";
import type { HowManyLabels } from "../labels";
import { HowManyGame, NUMBERS, isStarCount, type Round } from "../model/how-many-game";
import { howManySounds } from "./sounds";
import styles from "./how-many.module.css";

/** After the right answer, each animal is counted again this far apart. */
const RECOUNT_GAP_MS = 320;
/** The cheer before the recount starts, and the pause after it ends. */
const CHEER_MS = 550;
const LINGER_MS = 900;
/** A slight, fixed tilt per spot, so a group looks playful, not lined up. */
const TILT = [-7, 5, -3, 8, -5, 4, -6, 3, 7];
const LIFT = [0, -6, 4, -3, 6, -4, 2, -5, 3];

export function HowMany({ labels, storage }: GameProps<HowManyLabels>) {
  const sound = useSound(storage);
  const { synth } = sound;
  const store = useMemo(() => new GameStore(storage, "how-many"), [storage]);
  // Stars collected carry over between visits: a little collection to grow.
  const [game] = useState(
    () => new HowManyGame(Math.random, store.readJson("stars", isStarCount) ?? 0),
  );
  const [round, setRound] = useState<Round>(game.round);
  const [stars, setStars] = useState(game.stars);
  const nextTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (nextTimer.current) {
        clearTimeout(nextTimer.current);
      }
    },
    [],
  );

  const countAnimal = (index: number) => {
    const n = game.countAnimal(index);
    if (n === null) {
      return;
    }
    howManySounds.count(synth, n);
    setRound(game.round);
  };

  const answer = (choice: number) => {
    const result = game.answer(choice);
    if (result === "ignored") {
      return;
    }

    setRound(game.round);
    if (result === "wrong") {
      howManySounds.wrong(synth);
      return;
    }

    setStars(game.stars);
    store.writeJson("stars", game.stars);
    howManySounds.correct(synth, game.round.count, RECOUNT_GAP_MS / 1000);
    nextTimer.current = setTimeout(
      () => setRound(game.next()),
      CHEER_MS + game.round.count * RECOUNT_GAP_MS + LINGER_MS,
    );
  };

  const size = round.count <= 3 ? "big" : round.count <= 6 ? "medium" : "small";

  return (
    <div className={styles.meadow} data-solved={round.solved || undefined}>
      <div className={styles.sun} aria-hidden="true" />
      <div className={styles.grass} aria-hidden="true" />

      <div className={styles.stars} aria-label={`${labels.stars}: ${stars}`} role="status">
        <span aria-hidden="true">⭐</span>
        <span key={stars} className={styles.starCount}>
          {stars}
        </span>
      </div>

      <div className={styles.question}>
        <h2 className={styles.questionText}>
          {round.solved ? labels.great : labels.question}
        </h2>
        {!round.solved && <p className={styles.hint}>{labels.hint}</p>}
      </div>

      <div
        key={round.id}
        className={styles.animals}
        data-size={size}
        role="group"
        aria-label={labels.question}
      >
        {Array.from({ length: round.count }, (_, index) => {
          const order = round.counted.indexOf(index);
          // Once solved, every animal shows its place in the line, in turn.
          const badge = round.solved ? index + 1 : order === -1 ? null : order + 1;
          return (
            <button
              key={index}
              type="button"
              className={styles.animal}
              data-counted={order !== -1 || undefined}
              aria-label={badge === null ? round.animal : String(badge)}
              style={{
                "--tilt": `${TILT[index % TILT.length] ?? 0}deg`,
                "--lift": `${LIFT[index % LIFT.length] ?? 0}cqmin`,
                "--enter-delay": `${index * 90}ms`,
                "--recount-delay": `${CHEER_MS + index * RECOUNT_GAP_MS}ms`,
              }}
              onClick={() => countAnimal(index)}
            >
              <span className={styles.emoji} aria-hidden="true">
                {round.animal}
              </span>
              {badge !== null && (
                <span key={round.solved ? "recount" : "count"} className={styles.badge}>
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className={styles.choices}>
        {NUMBERS.map((choice) => {
          const isWrong = round.wrong.includes(choice);
          const isRight = round.solved && choice === round.count;
          return (
            <button
              key={choice}
              type="button"
              className={styles.choice}
              data-state={isRight ? "right" : isWrong ? "wrong" : undefined}
              disabled={isWrong || (round.solved && !isRight)}
              aria-label={String(choice)}
              onClick={() => answer(choice)}
            >
              <span className={styles.number}>{choice}</span>
              {/* Dots under the numeral, for children who cannot read it yet. */}
              <span className={styles.dots} aria-hidden="true">
                {Array.from({ length: choice }, (_, index) => (
                  <span key={index} className={styles.dot} />
                ))}
              </span>
            </button>
          );
        })}
      </div>

      {round.solved && (
        <div className={styles.burst} aria-hidden="true">
          {Array.from({ length: 8 }, (_, index) => (
            <span
              key={index}
              className={styles.sparkle}
              style={{ "--angle": `${index * 45}deg` }}
            >
              ⭐
            </span>
          ))}
        </div>
      )}

      <SoundToggle
        isOn={sound.isOn}
        labels={labels}
        variant="glass"
        onToggle={sound.toggle}
      />
    </div>
  );
}
