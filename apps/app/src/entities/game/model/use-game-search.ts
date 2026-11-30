import { useMessages } from "next-intl";
import { useMemo } from "react";
import { foldUzbekScript } from "@/shared/lib/i18n/uzbek-script";
import { GAME_LIST, type GameEntry } from "./game-registry";

/**
 * The games whose title or description match `query` in the current
 * language, folded the same way video search is (Latin/Cyrillic Uzbek,
 * apostrophes, case), so one search box finds both.
 */
export function useGameSearch(query: string): readonly GameEntry[] {
  const messages = useMessages().Games;

  return useMemo(() => {
    const needle = foldUzbekScript(query.trim());
    if (!needle) {
      return GAME_LIST;
    }

    return GAME_LIST.filter((game) => {
      const { title, description } = game.labels(messages);
      return foldUzbekScript(`${title} ${description}`).includes(needle);
    });
  }, [messages, query]);
}
