import { notFound } from "next/navigation";
import { getGame } from "@/data/shop";
import { pageTitle } from "@/i18n/server";
import { ExtendScreen } from "./screen";

export const generateMetadata = pageTitle("extend");

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const game = await getGame((await params).slug);
  if (!game) notFound();
  return <ExtendScreen game={game} />;
}
