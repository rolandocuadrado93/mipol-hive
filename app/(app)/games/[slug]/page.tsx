import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getGame } from "@/data/shop";
import { getLocale } from "@/i18n/server";
import { GameScreen } from "./screen";

// [slug] is the changing part of the address: /games/azul gives { slug: "azul" }.
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const game = await getGame((await params).slug);
  if (!game) return {};
  const locale = await getLocale();
  return { title: game.name[locale], description: game.description[locale] };
}

export default async function Page({ params }: Props) {
  const game = await getGame((await params).slug);
  if (!game) notFound();
  return <GameScreen game={game} />;
}
