import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { GameStore, SoundToggle, useSound, type GameProps } from "@repo/game-kit";
import type { BalloonPopLabels } from "../labels";
import {
  BalloonGame,
  LEVEL_IDS,
  POP_MS,
  ROUND_MS,
  START_HEALTH,
  isLevel,
  type Balloon,
  type BalloonColor,
  type Level,
  type Stage,
} from "../model/balloon-game";
import { balloonSounds } from "./sounds";
import styles from "./balloon-pop.module.css";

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

const LEVEL_ICON: Record<Level, string> = {
  slow: "🐢",
  medium: "🐇",
  fast: "🚀",
};

const CONFETTI = 10;
/** Starts ticking in the last seconds of the round. */
const TICK_FROM = 10;

interface View {
  balloons: readonly { balloon: Balloon; x: number; y: number }[];
  health: number;
  seconds: number;
  stage: Stage;
}

export function BalloonPop({ labels, storage }: GameProps<BalloonPopLabels>) {
  const sound = useSound(storage);
  const { synth } = sound;
  const store = useMemo(() => new GameStore(storage, "balloon-pop"), [storage]);
  // The littlest players start slow; a parent's pick is remembered.
  const [level, setLevel] = useState<Level>(() => store.readJson("level", isLevel) ?? "slow");
  const stageRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<BalloonGame | null>(null);
  const [view, setView] = useState<View>({
    balloons: [],
    health: START_HEALTH,
    seconds: ROUND_MS / 1000,
    stage: "ready",
  });
  const [clouds] = useState(makeClouds);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) {
      return;
    }

    const game = new BalloonGame(
      { width: stage.clientWidth, height: stage.clientHeight },
      Math.random,
    );
    gameRef.current = game;

    const observer = new ResizeObserver(() =>
      game.resize({ width: stage.clientWidth, height: stage.clientHeight }),
    );
    observer.observe(stage);

    let shownSeconds = -1;
    let frame = 0;
    function tick(now: number) {
      const escapedBefore = game.escaped;
      const stageBefore = game.stage;
      game.tick(now);

      if (game.escaped > escapedBefore && game.stage === "play") {
        balloonSounds.escaped(synth);
      }
      if (game.stage !== stageBefore) {
        if (game.stage === "won") {
          balloonSounds.won(synth);
        } else if (game.stage === "lost") {
          balloonSounds.lost(synth);
        }
      }

      const seconds = game.secondsLeft(now);
      if (seconds !== shownSeconds) {
        shownSeconds = seconds;
        if (game.stage === "play" && seconds > 0 && seconds <= TICK_FROM) {
          balloonSounds.tick(synth, seconds);
        }
      }

      setView(snapshot(game, now));
      frame = window.requestAnimationFrame(tick);
    }
    frame = window.requestAnimationFrame(tick);

    // Leaving the app mid-round pauses it, so the child comes back to the
    // pause screen rather than to balloons already rising.
    function handleVisibility() {
      if (document.visibilityState === "hidden") {
        game.pause(performance.now());
      }
    }
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", handleVisibility);
      observer.disconnect();
      gameRef.current = null;
    };
  }, [synth]);

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    const game = gameRef.current;
    const stage = stageRef.current;
    if (!game || !stage) {
      return;
    }

    const rect = stage.getBoundingClientRect();
    const now = performance.now();
    const popped = game.tap(event.clientX - rect.left, event.clientY - rect.top, now);
    if (popped) {
      balloonSounds.pop(synth, popped.color);
      navigator.vibrate?.(20);
      setView(snapshot(game, now));
    }
  }

  function play(next: Level) {
    const game = gameRef.current;
    if (!game) {
      return;
    }
    setLevel(next);
    store.writeJson("level", next);
    const now = performance.now();
    game.start(now, next);
    setView(snapshot(game, now));
  }

  function pause() {
    const game = gameRef.current;
    if (!game) {
      return;
    }
    const now = performance.now();
    game.pause(now);
    setView(snapshot(game, now));
  }

  function resume() {
    const game = gameRef.current;
    if (!game) {
      return;
    }
    const now = performance.now();
    game.resume(now);
    setView(snapshot(game, now));
  }

  /** On the pause screen a new speed applies from the next wave, no restart. */
  function changeSpeed(next: Level) {
    setLevel(next);
    store.writeJson("level", next);
    gameRef.current?.setLevel(next);
  }

  // Buttons inside the tap-anywhere sky must not count as taps on it.
  const stopTap = (event: PointerEvent) => event.stopPropagation();

  const levelPicker = (onPick: (level: Level) => void) => (
    <div className={styles.levels} role="group" aria-label={labels.speedTitle}>
      {LEVEL_IDS.map((id) => (
        <button
          key={id}
          className={styles.level}
          type="button"
          aria-pressed={id === level}
          onPointerDown={stopTap}
          onClick={() => onPick(id)}
        >
          <span className={styles.levelIcon} aria-hidden="true">
            {LEVEL_ICON[id]}
          </span>
          {labels[id]}
        </button>
      ))}
    </div>
  );

  const { health, seconds, stage } = view;
  const healthLevel = health > 50 ? "good" : health > 25 ? "low" : "danger";

  return (
    <div
      ref={stageRef}
      className={styles.sky}
      onPointerDown={handlePointerDown}
      onContextMenu={(event) => event.preventDefault()}
    >
      <div className={styles.clouds} aria-hidden="true">
        {clouds.map((cloud, index) => (
          <span
            key={index}
            className={styles.cloud}
            style={{
              "--cloud-y": `${cloud.y}%`,
              "--cloud-size": cloud.size,
              "--cloud-speed": `${cloud.speed}s`,
              "--cloud-delay": `${cloud.delay}s`,
            }}
          />
        ))}
      </div>
      <div className={styles.hills} aria-hidden="true" />

      <div className={styles.balloons} aria-hidden="true">
        {view.balloons.map(({ balloon, x, y }) => (
          <div
            key={balloon.id}
            className={styles.balloon}
            data-popped={balloon.poppedAt === null ? undefined : ""}
            style={{ "--x": x, "--y": y, "--sway-delay": `${-(balloon.id % 7) * 0.31}s` }}
          >
            {balloon.poppedAt === null ? (
              <BalloonShape color={balloon.color} />
            ) : (
              <Confetti color={balloon.color} />
            )}
          </div>
        ))}
      </div>

      {stage === "play" ? (
        <button
          className={styles.pause}
          type="button"
          aria-label={labels.pause}
          onPointerDown={stopTap}
          onClick={pause}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect x="6" y="5" width="4.2" height="14" rx="1.6" fill="currentColor" />
            <rect x="13.8" y="5" width="4.2" height="14" rx="1.6" fill="currentColor" />
          </svg>
        </button>
      ) : null}

      {stage === "play" || stage === "paused" ? (
        <div className={styles.hud}>
          <div
            className={styles.health}
            data-level={healthLevel}
            role="meter"
            aria-label={labels.health}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={health}
          >
            <span className={styles.heart} aria-hidden="true">
              ❤️
            </span>
            <span className={styles.bar} aria-hidden="true">
              <span className={styles.fill} style={{ "--health": health / 100 }} />
            </span>
            {/* Re-keyed so the number shakes each time it drops. */}
            <span key={health} className={styles.percent}>
              {health}%
            </span>
          </div>
          <div
            className={styles.clock}
            data-hurry={seconds <= TICK_FROM ? "" : undefined}
            role="timer"
            aria-label={labels.timeLeft}
          >
            ⏱ {formatTime(seconds)}
          </div>
        </div>
      ) : null}

      {stage === "ready" ? (
        <div className={styles.result} data-stage={stage}>
          <div className={styles.card} role="dialog" aria-labelledby="balloon-speed">
            <span className={styles.resultIcon} aria-hidden="true">
              🎈
            </span>
            <h2 id="balloon-speed" className={styles.resultTitle}>
              {labels.speedTitle}
            </h2>
            {levelPicker(play)}
          </div>
        </div>
      ) : null}

      {stage === "paused" ? (
        <div className={styles.result} data-stage={stage}>
          <div className={styles.card} role="dialog" aria-labelledby="balloon-paused">
            <span className={styles.resultIcon} aria-hidden="true">
              ⏸️
            </span>
            <h2 id="balloon-paused" className={styles.resultTitle}>
              {labels.paused}
            </h2>
            <button
              className={styles.restart}
              type="button"
              onPointerDown={stopTap}
              onClick={resume}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />
              </svg>
              {labels.resume}
            </button>
            <button
              className={styles.secondary}
              type="button"
              onPointerDown={stopTap}
              onClick={() => play(level)}
            >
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
              {labels.restart}
            </button>
            <p className={styles.levelsTitle}>{labels.speedTitle}</p>
            {levelPicker(changeSpeed)}
          </div>
        </div>
      ) : null}

      {stage === "won" || stage === "lost" ? (
        <div className={styles.result} data-stage={stage}>
          <div className={styles.card} role="dialog" aria-labelledby="balloon-result">
            <span className={styles.resultIcon} aria-hidden="true">
              {stage === "won" ? "🏆" : "🎈"}
            </span>
            <h2 id="balloon-result" className={styles.resultTitle}>
              {stage === "won" ? labels.wonTitle : labels.lostTitle}
            </h2>
            <p className={styles.resultText}>
              {stage === "won" ? labels.wonText : labels.lostText}
            </p>
            {stage === "won" ? (
              <p className={styles.resultHealth}>❤️ {health}%</p>
            ) : null}
            <button
              className={styles.restart}
              type="button"
              onPointerDown={stopTap}
              onClick={() => play(level)}
            >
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
            <p className={styles.levelsTitle}>{labels.speedTitle}</p>
            {levelPicker(play)}
          </div>
          {stage === "won" ? <Celebration /> : null}
        </div>
      ) : null}

      <SoundToggle
        isOn={sound.isOn}
        labels={labels}
        variant="glass"
        onToggle={sound.toggle}
      />
    </div>
  );
}

function snapshot(game: BalloonGame, now: number): View {
  return {
    balloons: game.balloons.map((balloon) => ({
      balloon,
      ...game.positionOf(balloon, now),
    })),
    health: game.health,
    seconds: game.secondsLeft(now),
    stage: game.stage,
  };
}

function BalloonShape({ color }: { color: BalloonColor }) {
  const [light, mid, dark] = PALETTE[color];
  const id = `balloon-${color}`;
  return (
    <svg viewBox="0 0 100 230" className={styles.shape}>
      <defs>
        <radialGradient id={id} cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor={light} />
          <stop offset="55%" stopColor={mid} />
          <stop offset="100%" stopColor={dark} />
        </radialGradient>
      </defs>
      <path
        d="M50 112 C46 140 58 160 48 182 C40 200 54 214 50 228"
        fill="none"
        stroke="rgba(255,255,255,0.85)"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path d="M44 114 L56 114 L52 104 L48 104 Z" fill={dark} />
      <path
        d="M50 4 C78 4 96 26 96 52 C96 80 72 104 50 106 C28 104 4 80 4 52 C4 26 22 4 50 4 Z"
        fill={`url(#${id})`}
      />
      <ellipse cx="32" cy="32" rx="9" ry="15" fill="#fff" opacity="0.55" transform="rotate(-25 32 32)" />
    </svg>
  );
}

function Confetti({ color }: { color: BalloonColor }) {
  const [light, mid] = PALETTE[color];
  return (
    <div className={styles.confetti} style={{ "--pop-ms": `${POP_MS}ms` }}>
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

/** Balloons floating up behind the winning card. */
function Celebration() {
  const colors = Object.keys(PALETTE) as BalloonColor[];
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
          <BalloonShape color={colors[index % colors.length] ?? "red"} />
        </div>
      ))}
    </div>
  );
}

function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, "0")}`;
}

function makeClouds() {
  return Array.from({ length: 5 }, (_, index) => ({
    y: 6 + index * 13 + Math.random() * 6,
    size: 0.7 + Math.random() * 0.7,
    speed: 40 + Math.random() * 40,
    delay: -Math.random() * 60,
  }));
}
