import { useEffect, useMemo, useState } from "react";
import { GameStore } from "./game-store";
import { Synth } from "./synth";
import type { GameStorage } from "./types";

/**
 * The sound on/off switch, shared by every game: a parent who mutes one game
 * has muted them all. Returns the synth to play through and the toggle.
 */
export function useSound(storage: GameStorage) {
  const store = useMemo(() => new GameStore(storage, "shared"), [storage]);
  const [isOn, setIsOn] = useState(() => store.readJson("sound", isBoolean) ?? true);
  // Creating a Synth is free: it opens no audio context until it first plays.
  const [synth] = useState(() => new Synth(isOn));

  useEffect(() => {
    synth.enabled = isOn;
    store.writeJson("sound", isOn);
  }, [isOn, store, synth]);

  useEffect(() => () => synth.dispose(), [synth]);

  return { synth, isOn, toggle: () => setIsOn((value) => !value) };
}

function isBoolean(value: unknown): value is boolean {
  return typeof value === "boolean";
}
