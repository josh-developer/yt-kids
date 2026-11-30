import { useEffect, useRef, useState } from "react";
import { SoundToggle, useSound, type GameProps } from "@repo/game-kit";
import type { PopNumberLabels } from "../labels";
import {
  COLORS,
  MODES,
  PER_SCREEN,
  PopNumberGame,
  type BalloonColor,
  type Mode,
} from "../model/pop-number-game";
import { popNumberSounds } from "./sounds";
import styles from "./pop-number.module.css";

/** Body colours: light, mid and dark, for the shine and the shading. */
const PALETTE: Record<BalloonColor, [string, string, string]> = {
  red: ["#ff9a9a", "#ff4d4d", "#d42a3a"],
  orange: ["#ffc58a", "#ff9433", "#e06a12"],
  yellow: ["#fff3a0", "#ffd93b", "#e8b10c"],
  green: ["#a8f0a0", "#4fcf5c", "#2c9c3c"],
  blue: ["#a5d8ff", "#4aa3ff", "#2370d9"],
  purple: ["#d6b4ff", "#a066ff", "#7438d6"],
  pink: ["#ffc2e2", "#ff73b9", "#e0408f"],
};

const CONFETTI = 10;
/** A slight, fixed bob offset per spot, so the balloons don't move in step. */
const BOB_DELAY = [0, -0.7, -1.3, -0.4, -1.8, -1, -0.2, -1.5, -0.9, -2.1];
const LIFT = [0, -4, 3, -2, 5, -5, 2, -3, 4, -1];
/** A popped balloon's spot gets the next letter after this long. */
const REFILL_MS = 1500;

interface View {
  next: number;
  round: number;
  /** Bumps on every refill, so the view re-reads the balloons. */
  shown: number;
  mode: Mode;
  /** Re-keys the shaking balloon so a second wrong tap shakes it again. */
  shake: { index: number; times: number } | null;
}

export function PopNumber({ labels, storage }: GameProps<PopNumberLabels>) {
  const sound = useSound(storage);
  const { synth } = sound;
  // Always opens on numbers (123); the alphabet is one tap away.
  const [game] = useState(() => new PopNumberGame());
  const [view, setView] = useState<View>(() => snapshot(game));
  const refillTimers = useRef(new Set<ReturnType<typeof setTimeout>>());

  const clearRefills = () => {
    for (const timer of refillTimers.current) {
      clearTimeout(timer);
    }
    refillTimers.current.clear();
  };

  useEffect(() => clearRefills, []);

  const tap = (index: number) => {
    const result = game.tap(index);
    if (result === "ignored") {
      return;
    }
    if (result === "wrong") {
      popNumberSounds.wrong(synth);
      navigator.vibrate?.([30, 40, 30]);
      setView((current) => ({
        ...current,
        shake: { index, times: (current.shake?.times ?? 0) + 1 },
      }));
      return;
    }

    popNumberSounds.pop(synth, index);
    navigator.vibrate?.(20);
    if (game.done) {
      popNumberSounds.won(synth);
    } else if (game.hasMore) {
      // The next letter not yet shown floats into the popped balloon's spot.
      const spot = game.spotOf(index);
      const round = game.round;
      const timer = setTimeout(() => {
        refillTimers.current.delete(timer);
        if (game.round === round && game.refill(spot)) {
          setView(snapshot(game));
        }
      }, REFILL_MS);
      refillTimers.current.add(timer);
    }
    setView(snapshot(game));
  };

  const restart = () => {
    clearRefills();
    game.restart();
    setView(snapshot(game));
  };

  const changeMode = (mode: Mode) => {
    if (mode === game.mode) {
      return;
    }
    clearRefills();
    game.setMode(mode);
    setView(snapshot(game));
  };

  const done = game.done;
  const nextLabel = game.nextLabel;

  return (
    <div className={styles.sky}>
      <div className={styles.hills} aria-hidden="true" />

      <div className={styles.target} role="status" aria-live="polite">
        {nextLabel !== null && (
          <>
            <span className={styles.targetLabel}>{labels.next}</span>
            <span key={nextLabel} className={styles.targetNumber}>
              {nextLabel}
            </span>
          </>
        )}
      </div>

      <div className={styles.modes} role="group" aria-label={labels.modeTitle}>
        {MODES.map((mode) => (
          <button
            key={mode}
            type="button"
            className={styles.mode}
            aria-pressed={view.mode === mode}
            onClick={() => changeMode(mode)}
          >
            {labels[mode]}
          </button>
        ))}
      </div>

      <div key={view.round} className={styles.balloons} role="group" aria-label={labels.title}>
        {game.balloons.map(({ index, label, color }, spot) => {
          const popped = game.isPopped(index);
          const shakeKey = view.shake?.index === index ? `shake-${view.shake.times}` : "still";
          return (
            <div
              key={spot}
              className={styles.slot}
              style={{
                "--bob-delay": `${BOB_DELAY[spot] ?? 0}s`,
                "--lift": `${LIFT[spot] ?? 0}cqmin`,
                // The first balloons rise in one after another; refills at once.
                "--enter-delay": `${index < PER_SCREEN ? spot * 60 : 0}ms`,
              }}
            >
              {popped ? (
                <Confetti key={index} color={color} />
              ) : (
                <button
                  key={`${index}-${shakeKey}`}
                  type="button"
                  className={styles.balloon}
                  data-shake={shakeKey === "still" ? undefined : ""}
                  aria-label={label}
                  onClick={() => tap(index)}
                >
                  <BalloonShape color={color} label={label} />
                </button>
              )}
            </div>
          );
        })}
      </div>

      {done && (
        <div className={styles.result}>
          <div className={styles.card} role="dialog" aria-labelledby="pop-number-won">
            <span className={styles.resultIcon} aria-hidden="true">
              🏆
            </span>
            <h2 id="pop-number-won" className={styles.resultTitle}>
              {labels.wonTitle}
            </h2>
            <p className={styles.resultText}>
              {view.mode === "letters" ? labels.wonLetters : labels.wonNumbers}
            </p>
            <p className={styles.resultNumbers} data-mode={view.mode} aria-hidden="true">
              {game.sequence.join(" ")}
            </p>
            <button className={styles.restart} type="button" onClick={restart} autoFocus>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M20 12a8 8 0 1 1-2.34-5.66M20 4v5h-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              {labels.playAgain}
            </button>
            <div className={styles.cardModes} role="group" aria-label={labels.modeTitle}>
              {MODES.map((mode) => (
                <button
                  key={mode}
                  type="button"
                  className={styles.mode}
                  aria-pressed={view.mode === mode}
                  onClick={() => changeMode(mode)}
                >
                  {labels[mode]}
                </button>
              ))}
            </div>
          </div>
          <Celebration />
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

function snapshot(game: PopNumberGame): View {
  return {
    next: game.next,
    round: game.round,
    shown: game.shown,
    mode: game.mode,
    shake: null,
  };
}

function BalloonShape({ color, label }: { color: BalloonColor; label?: string }) {
  const [light, mid, dark] = PALETTE[color];
  const id = `pop-number-${color}`;
  return (
    <svg viewBox="0 0 100 160" className={styles.shape} aria-hidden="true">
      <defs>
        <radialGradient id={id} cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor={light} />
          <stop offset="55%" stopColor={mid} />
          <stop offset="100%" stopColor={dark} />
        </radialGradient>
      </defs>
      <path
        d="M50 112 C45 125 56 138 49 158"
        fill="none"
        stroke="rgba(255,255,255,0.9)"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path d="M44 114 L56 114 L52 104 L48 104 Z" fill={dark} />
      <path
        d="M50 4 C78 4 96 26 96 52 C96 80 72 104 50 106 C28 104 4 80 4 52 C4 26 22 4 50 4 Z"
        fill={`url(#${id})`}
      />
      <ellipse cx="28" cy="30" rx="7" ry="13" fill="#fff" opacity="0.5" transform="rotate(-25 28 30)" />
      {label !== undefined && (
        <text
          x="50"
          y="57"
          className={styles.balloonNumber}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={label.length > 1 ? 44 : 54}
        >
          {label}
        </text>
      )}
    </svg>
  );
}

function Confetti({ color }: { color: BalloonColor }) {
  const [light, mid] = PALETTE[color];
  return (
    <div className={styles.confetti} aria-hidden="true">
      {Array.from({ length: CONFETTI }, (_, index) => {
        const angle = (index / CONFETTI) * Math.PI * 2;
        const distance = 9 + (index % 3) * 3;
        return (
          <span
            key={index}
            className={styles.piece}
            style={{
              "--dx": `${Math.cos(angle) * distance}cqmin`,
              "--dy": `${Math.sin(angle) * distance}cqmin`,
              "--color": index % 2 ? light : mid,
              "--spin": `${(index % 2 ? 1 : -1) * (90 + index * 20)}deg`,
            }}
          />
        );
      })}
    </div>
  );
}

/** Balloons floating up behind the congratulations card. */
function Celebration() {
  return (
    <div className={styles.celebration} aria-hidden="true">
      {Array.from({ length: 12 }, (_, index) => (
        <div
          key={index}
          className={styles.party}
          style={{
            "--party-x": `${4 + ((index * 37) % 92)}%`,
            "--party-delay": `${(index % 6) * 0.35}s`,
            "--party-speed": `${4 + (index % 4)}s`,
          }}
        >
          <BalloonShape color={COLORS[index % COLORS.length] ?? "red"} />
        </div>
      ))}
    </div>
  );
}
