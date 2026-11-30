import type { ReactNode } from "react";
import type { MoonPhase } from "../model/moon-game";

export type Mood = "calm" | "happy" | "sad";

export const KINDS = [
  "moon",
  "sun",
  "star",
  "cloud",
  "earth",
  "ringedPlanet",
  "redPlanet",
  "icePlanet",
  "comet",
] as const;

export type Kind = (typeof KINDS)[number];

export function moodFor(phase: MoonPhase): Mood {
  if (phase === "celebrating" || phase === "leaving") {
    return "happy";
  }
  if (phase === "sad" || phase === "sinking") {
    return "sad";
  }
  return "calm";
}

interface Character {
  /** Everything behind the face, in a 200×200 box. */
  body: ReactNode;
  /** Drawn over the face (a ring passing in front, say). */
  front?: ReactNode;
  /** Where the face sits and how big it is. */
  face: { cx: number; cy: number; scale: number };
  /** Halo colour, and the colour of the burst when caught. */
  glow: string;
  /** Multiplies the catch sparkle's pitch, so each friend sounds its own. */
  pitch: number;
}

const CHARACTERS: Record<Kind, Character> = {
  moon: {
    body: (
      <>
        <Radial id="moon" stops={["#fffbe0", "#ffe680", "#f5c842"]} />
        <circle cx="100" cy="100" r="92" fill="url(#sky-moon)" />
        <g fill="#f2cf5b" opacity="0.65">
          <circle cx="58" cy="52" r="13" />
          <circle cx="146" cy="68" r="9" />
          <circle cx="140" cy="150" r="14" />
          <circle cx="48" cy="140" r="7" />
        </g>
      </>
    ),
    face: { cx: 100, cy: 100, scale: 1 },
    glow: "rgba(255, 230, 128, 0.6)",
    pitch: 1,
  },

  sun: {
    body: (
      <>
        <Radial id="sun" stops={["#fff3a0", "#ffc93c", "#ff9f1c"]} />
        <g fill="#ffb32c">
          {Array.from({ length: 12 }, (_, index) => (
            <rect
              key={index}
              x="92"
              y="2"
              width="16"
              height="34"
              rx="8"
              transform={`rotate(${index * 30} 100 100)`}
            />
          ))}
        </g>
        <circle cx="100" cy="100" r="64" fill="url(#sky-sun)" />
      </>
    ),
    face: { cx: 100, cy: 100, scale: 0.7 },
    glow: "rgba(255, 180, 60, 0.7)",
    pitch: 1.12,
  },

  star: {
    body: (
      <>
        <Radial id="star" stops={["#fffbd0", "#ffe14d", "#ffbe1a"]} />
        <path
          d={starPath(100, 108, 90, 42)}
          fill="url(#sky-star)"
          stroke="#ffcf33"
          strokeWidth="14"
          strokeLinejoin="round"
        />
      </>
    ),
    face: { cx: 100, cy: 112, scale: 0.52 },
    glow: "rgba(255, 236, 120, 0.75)",
    pitch: 1.33,
  },

  cloud: {
    body: (
      <>
        <Linear id="cloud" stops={["#ffffff", "#e3eeff"]} />
        <g fill="url(#sky-cloud)">
          <circle cx="62" cy="118" r="38" />
          <circle cx="102" cy="92" r="50" />
          <circle cx="146" cy="116" r="38" />
          <rect x="40" y="110" width="128" height="46" rx="23" />
        </g>
      </>
    ),
    face: { cx: 104, cy: 118, scale: 0.58 },
    glow: "rgba(220, 235, 255, 0.6)",
    pitch: 0.89,
  },

  earth: {
    body: (
      <>
        <Radial id="earth" stops={["#9fe0ff", "#3fa9f5", "#1f6fd1"]} />
        <ClipDisc id="earth" r={90} />
        <circle cx="100" cy="100" r="90" fill="url(#sky-earth)" />
        <g fill="#5ccf6b" clipPath="url(#clip-earth)">
          <path d="M30 70 Q55 40 85 52 Q95 75 70 88 Q50 100 34 92 Z" />
          <path d="M120 30 Q160 34 172 70 Q150 80 132 66 Q112 52 120 30 Z" />
          <path d="M126 140 Q160 128 178 150 Q160 186 128 176 Q112 160 126 140 Z" />
          <path d="M40 150 Q62 140 74 160 Q62 178 44 170 Z" />
        </g>
      </>
    ),
    face: { cx: 100, cy: 104, scale: 0.85 },
    glow: "rgba(120, 200, 255, 0.6)",
    pitch: 0.94,
  },

  ringedPlanet: {
    body: (
      <>
        <Radial id="ringed" stops={["#ffe6b8", "#ffc985", "#f29e5c"]} />
        <ClipDisc id="ringed" r={66} />
        {/* The ring's far half, behind the planet. */}
        <path
          d="M8 128 A92 22 -10 0 1 192 96"
          fill="none"
          stroke="#c9a7ff"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <circle cx="100" cy="100" r="66" fill="url(#sky-ringed)" />
        <g fill="#f6b46f" opacity="0.55" clipPath="url(#clip-ringed)">
          <rect x="20" y="60" width="160" height="10" rx="5" />
          <rect x="20" y="140" width="160" height="12" rx="6" />
        </g>
      </>
    ),
    // The ring's near half crosses below the face.
    front: (
      <path
        d="M192 96 A92 22 -10 0 1 8 128"
        fill="none"
        stroke="#b48cff"
        strokeWidth="10"
        strokeLinecap="round"
      />
    ),
    face: { cx: 100, cy: 92, scale: 0.6 },
    glow: "rgba(200, 160, 255, 0.55)",
    pitch: 1.06,
  },

  redPlanet: {
    body: (
      <>
        <Radial id="red" stops={["#ffb08a", "#ff7a4d", "#d94a2b"]} />
        <circle cx="100" cy="100" r="82" fill="url(#sky-red)" />
        <g fill="#c94429" opacity="0.5">
          <circle cx="60" cy="62" r="11" />
          <circle cx="146" cy="78" r="8" />
          <circle cx="136" cy="146" r="13" />
          <circle cx="56" cy="136" r="6" />
        </g>
      </>
    ),
    face: { cx: 100, cy: 102, scale: 0.78 },
    glow: "rgba(255, 130, 90, 0.55)",
    pitch: 0.84,
  },

  icePlanet: {
    body: (
      <>
        <Radial id="ice" stops={["#d6fbff", "#7fd8ff", "#6a7dff"]} />
        <ClipDisc id="ice" r={82} />
        <circle cx="100" cy="100" r="82" fill="url(#sky-ice)" />
        <g fill="#ffffff" opacity="0.28" clipPath="url(#clip-ice)">
          <rect x="10" y="46" width="180" height="12" rx="6" />
          <rect x="10" y="148" width="180" height="16" rx="8" />
        </g>
      </>
    ),
    face: { cx: 100, cy: 102, scale: 0.78 },
    glow: "rgba(140, 200, 255, 0.6)",
    pitch: 1.19,
  },

  comet: {
    body: (
      <>
        <defs>
          <linearGradient id="sky-tail" x1="1" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor="#bdf0ff" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#bdf0ff" stopOpacity="0" />
          </linearGradient>
        </defs>
        <Radial id="comet" stops={["#ffffff", "#bdeeff", "#5cc8ff"]} />
        <path d="M86 92 L4 6 L28 4 L112 82 Z" fill="url(#sky-tail)" />
        <path d="M100 136 L6 70 L14 50 L118 108 Z" fill="url(#sky-tail)" opacity="0.7" />
        <circle cx="124" cy="124" r="56" fill="url(#sky-comet)" />
      </>
    ),
    face: { cx: 124, cy: 124, scale: 0.58 },
    glow: "rgba(150, 225, 255, 0.7)",
    pitch: 1.26,
  },
};

export function characterFor(kind: string): Character {
  return CHARACTERS[kind as Kind] ?? CHARACTERS.moon;
}

export function SkyCharacter({ kind, mood }: { kind: string; mood: Mood }) {
  const character = characterFor(kind);
  const { cx, cy, scale } = character.face;

  return (
    <svg viewBox="0 0 200 200" aria-hidden="true">
      {character.body}
      <g transform={`translate(${cx} ${cy}) scale(${scale}) translate(-100 -100)`}>
        <Face mood={mood} />
      </g>
      {character.front}
    </svg>
  );
}

/** One face for every friend, drawn in a 200×200 box centred on 100,100. */
function Face({ mood }: { mood: Mood }) {
  return (
    <>
      <g fill="#ff9eb1" opacity={mood === "happy" ? 0.85 : 0.45}>
        <circle cx="56" cy="118" r="14" />
        <circle cx="144" cy="118" r="14" />
      </g>

      {mood === "happy" ? (
        <g fill="none" stroke="#5a3d1e" strokeWidth="7" strokeLinecap="round">
          <path d="M60 92 Q72 76 84 92" />
          <path d="M116 92 Q128 76 140 92" />
        </g>
      ) : (
        <g fill="#5a3d1e">
          <ellipse cx="72" cy="90" rx="9" ry={mood === "sad" ? 8 : 11} />
          <ellipse cx="128" cy="90" rx="9" ry={mood === "sad" ? 8 : 11} />
          <circle cx="75" cy="86" r="3" fill="#fff" />
          <circle cx="131" cy="86" r="3" fill="#fff" />
        </g>
      )}

      {mood === "sad" ? (
        <g fill="none" stroke="#5a3d1e" strokeWidth="5" strokeLinecap="round">
          <path d="M58 70 L84 64" />
          <path d="M142 70 L116 64" />
        </g>
      ) : null}

      {mood === "happy" ? (
        <path d="M66 122 Q100 162 134 122 Z" fill="#7a3b2e" />
      ) : (
        <path
          d={mood === "sad" ? "M76 140 Q100 120 124 140" : "M80 124 Q100 140 120 124"}
          fill="none"
          stroke="#5a3d1e"
          strokeWidth="7"
          strokeLinecap="round"
        />
      )}

      {mood === "sad" ? (
        <path d="M134 102 Q140 114 134 120 Q128 114 134 102 Z" fill="#7cc8ff" />
      ) : null}
    </>
  );
}

function Radial({ id, stops }: { id: string; stops: [string, string, string] }) {
  return (
    <defs>
      <radialGradient id={`sky-${id}`} cx="40%" cy="35%" r="70%">
        <stop offset="0%" stopColor={stops[0]} />
        <stop offset="60%" stopColor={stops[1]} />
        <stop offset="100%" stopColor={stops[2]} />
      </radialGradient>
    </defs>
  );
}

function Linear({ id, stops }: { id: string; stops: [string, string] }) {
  return (
    <defs>
      <linearGradient id={`sky-${id}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={stops[0]} />
        <stop offset="100%" stopColor={stops[1]} />
      </linearGradient>
    </defs>
  );
}

function ClipDisc({ id, r }: { id: string; r: number }) {
  return (
    <defs>
      <clipPath id={`clip-${id}`}>
        <circle cx="100" cy="100" r={r} />
      </clipPath>
    </defs>
  );
}

function starPath(cx: number, cy: number, outer: number, inner: number) {
  const points = Array.from({ length: 10 }, (_, index) => {
    const radius = index % 2 === 0 ? outer : inner;
    const angle = -Math.PI / 2 + (index * Math.PI) / 5;
    return `${(cx + radius * Math.cos(angle)).toFixed(1)} ${(cy + radius * Math.sin(angle)).toFixed(1)}`;
  });
  return `M${points.join(" L")} Z`;
}
