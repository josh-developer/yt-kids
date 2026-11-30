import { useEffect, useRef, useState, type PointerEvent } from "react";
import { SoundToggle, useSound, type GameProps } from "@repo/game-kit";
import type { CatchTheMoonLabels } from "../labels";
import { MoonGame, type Moon, type Stage } from "../model/moon-game";
import { moonSounds } from "./chimes";
import { KINDS, SkyCharacter, characterFor, moodFor } from "./characters";
import styles from "./catch-the-moon.module.css";

const STAR_COUNT = 90;
const BURST_COLORS = ["#fff6b0", "#ffd84d", "#ffffff", "#ffb3d1", "#a8e1ff"];
const BURST_SIZE = 18;

export function CatchTheMoon({ labels, storage }: GameProps<CatchTheMoonLabels>) {
  const sound = useSound(storage);
  const { synth } = sound;
  const stageRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<MoonGame | null>(null);
  const [moon, setMoon] = useState<Moon | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [stage, setStage] = useState<Stage>("play");
  const [collected, setCollected] = useState<readonly string[]>([]);
  // The sky is drawn once per visit; the game only mounts in the browser.
  const [stars] = useState(() => makeStars(STAR_COUNT));

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) {
      return;
    }

    const game = new MoonGame(
      { width: stage.clientWidth, height: stage.clientHeight },
      Math.random,
      KINDS,
    );
    gameRef.current = game;
    game.start(performance.now());
    setMoon(game.moon);
    let shownSeconds: number | null = null;

    const observer = new ResizeObserver(() =>
      game.resize({ width: stage.clientWidth, height: stage.clientHeight }),
    );
    observer.observe(stage);

    let frame = 0;
    function tick(now: number) {
      const before = game.moon;
      const stageBefore = game.stage;
      if (game.tick(now)) {
        const after = game.moon;
        if (after?.phase === "sad" && before?.phase !== "sad") {
          moonSounds.missed(synth);
        }
        if (game.stage !== stageBefore) {
          if (game.stage === "gathering") {
            moonSounds.fanfare(synth);
          } else if (game.stage === "farewell") {
            moonSounds.farewell(synth);
          }
          setStage(game.stage);
        }
        setMoon(after);
      }
      // Re-render only when the number itself changes, not every frame.
      const seconds = game.secondsLeft(now);
      if (seconds !== shownSeconds) {
        shownSeconds = seconds;
        setSecondsLeft(seconds);
        if (seconds !== null) {
          moonSounds.countdown(synth, seconds);
        }
      }
      frame = window.requestAnimationFrame(tick);
    }
    frame = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(frame);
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
    const caught = game.tap(
      event.clientX - rect.left,
      event.clientY - rect.top,
      performance.now(),
    );
    if (caught) {
      moonSounds.caught(synth, characterFor(game.moon?.kind ?? "moon").pitch);
      navigator.vibrate?.(25);
      setMoon(game.moon);
      setCollected([...game.collected]);
    }
  }

  function restart() {
    const game = gameRef.current;
    if (!game) {
      return;
    }

    game.restart(performance.now());
    setMoon(game.moon);
    setStage(game.stage);
    setCollected([]);
  }

  const isCelebrating = moon?.phase === "celebrating" || moon?.phase === "leaving";

  return (
    <div
      ref={stageRef}
      className={styles.sky}
      onPointerDown={handlePointerDown}
      onContextMenu={(event) => event.preventDefault()}
    >
      <div className={styles.stars} aria-hidden="true">
        {stars.map((star, index) => (
          <span
            key={index}
            className={styles.star}
            style={{
              "--sx": `${star.x}%`,
              "--sy": `${star.y}%`,
              "--size": `${star.size}px`,
              "--twinkle": `${star.duration}s`,
              "--delay": `${star.delay}s`,
            }}
          />
        ))}
      </div>

      {moon && moon.phase !== "gap" ? (
        <div
          key={moon.id}
          className={styles.moon}
          data-phase={moon.phase}
          role="img"
          aria-label={labels[moon.kind as keyof CatchTheMoonLabels] ?? labels.moon}
          style={{
            "--glow": characterFor(moon.kind).glow,
            "--x": moon.x,
            "--y": moon.y,
            "--cx": moon.corner.x,
            "--cy": moon.corner.y,
          }}
        >
          <SkyCharacter kind={moon.kind} mood={moodFor(moon.phase)} />
        </div>
      ) : null}

      {moon && isCelebrating ? (
        <Burst key={`burst-${moon.id}`} x={moon.x} y={moon.y} />
      ) : null}

      {stage === "play" ? (
        <ul className={styles.tray} aria-label={labels.collection}>
          {KINDS.map((kind) => {
            const isCollected = collected.includes(kind);
            return (
              <li
                // Re-keyed when caught, so the icon pops as it lights up.
                key={`${kind}-${isCollected}`}
                className={styles.trayItem}
                data-collected={isCollected ? "" : undefined}
                aria-label={labels[kind]}
              >
                <SkyCharacter kind={kind} mood="calm" />
              </li>
            );
          })}
        </ul>
      ) : null}

      {stage === "gathering" || stage === "farewell" ? (
        <div className={styles.finale} data-stage={stage} aria-label={labels.collection}>
          {stage === "farewell" ? (
            <span className={styles.hooray} aria-hidden="true">
              🎉
            </span>
          ) : null}
          <ul className={styles.finaleGrid}>
            {KINDS.map((kind, index) => (
              <li
                key={kind}
                className={styles.finaleFriend}
                style={{
                  "--glow": characterFor(kind).glow,
                  "--order": index,
                }}
              >
                <div className={styles.finaleBody}>
                  <SkyCharacter kind={kind} mood="happy" />
                </div>
                {/* A sibling, not a child: the friend shrinks away, its stars don't. */}
                {stage === "farewell" ? <Burst size={10} spread={0.55} /> : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {stage === "done" ? (
        <button
          className={styles.restart}
          type="button"
          aria-label={labels.playAgain}
          onPointerDown={(event) => event.stopPropagation()}
          onClick={restart}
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
        </button>
      ) : null}

      {secondsLeft !== null ? (
        // Keyed by the number so each one gets its own little pop.
        <span key={secondsLeft} className={styles.countdown} aria-hidden="true">
          {secondsLeft}
        </span>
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

/**
 * Stars flying out from a point: at `x, y` (fractions of the sky) when given,
 * otherwise from the centre of whatever it sits in.
 */
function Burst({
  x,
  y,
  size = BURST_SIZE,
  spread = 1,
}: {
  x?: number;
  y?: number;
  size?: number;
  spread?: number;
}) {
  return (
    <div
      className={styles.burst}
      aria-hidden="true"
      style={x === undefined ? undefined : { "--x": x, "--y": y ?? 0.5 }}
    >
      {Array.from({ length: size }, (_, index) => {
        const angle = (index / size) * Math.PI * 2 + (index % 3) * 0.2;
        const distance = (22 + (index % 4) * 6) * spread;
        return (
          <span
            key={index}
            className={styles.spark}
            style={{
              "--dx": `${Math.cos(angle) * distance}cqmin`,
              "--dy": `${Math.sin(angle) * distance}cqmin`,
              "--spin": `${(index % 2 ? 1 : -1) * (120 + index * 15)}deg`,
              "--color": BURST_COLORS[index % BURST_COLORS.length],
              "--spark-size": `${(3 + (index % 3) * 1.5) * Math.max(spread, 0.6)}cqmin`,
              "--spark-delay": `${(index % 5) * 30}ms`,
            }}
          >
            ★
          </span>
        );
      })}
    </div>
  );
}

function makeStars(count: number) {
  return Array.from({ length: count }, () => ({
    x: Math.random() * 100,
    y: Math.random() * 100,
    size: 1 + Math.random() * 2.6,
    duration: 1.6 + Math.random() * 2.8,
    delay: -Math.random() * 4,
  }));
}
