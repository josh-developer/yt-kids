import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { createMetadata } from "@repo/seo/metadata";
import { GAMES, isGameId } from "@/shared/config/games";
import { KidsTubeApp } from "../../../_shell/kids-tube-app";

type GameParams = { params: Promise<{ locale: Locale; gameId: string }> };

export async function generateMetadata({
  params,
}: GameParams): Promise<Metadata> {
  const { locale, gameId } = await params;
  if (!isGameId(gameId)) {
    return {};
  }

  const [tMetadata, tGames] = await Promise.all([
    getTranslations({ locale, namespace: "Metadata" }),
    getTranslations({ locale, namespace: "Games" }),
  ]);
  const { messageKey } = GAMES[gameId];

  return createMetadata({
    title: tMetadata("page", { page: tGames(`${messageKey}.title`) }),
    description: tGames(`${messageKey}.description`),
    pathname: `/games/${gameId}`,
    locale,
  });
}

export default async function GameRoute({ params }: GameParams) {
  const { locale, gameId } = await params;
  if (!isGameId(gameId)) {
    notFound();
  }

  setRequestLocale(locale);

  return <KidsTubeApp initialRoute={{ view: "game", gameId }} />;
}
