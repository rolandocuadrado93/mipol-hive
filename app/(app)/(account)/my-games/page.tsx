import { notFound } from "next/navigation";
import { getGame } from "@/data/shop";
import { pageTitle } from "@/i18n/server";
import { ReturnScreen } from "./screen";

export const generateMetadata = pageTitle("return");

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const game = await getGame((await params).slug);
  if (!game) notFound();
  return <ReturnScreen game={game} />;
}
