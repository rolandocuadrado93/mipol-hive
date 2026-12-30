import { notFound } from "next/navigation";
import { getGame } from "@/data/shop";
import { pageTitle } from "@/i18n/server";
import { RentScreen } from "./screen";

export const generateMetadata = pageTitle("rent");

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const game = await getGame((await params).slug);
  if (!game) notFound();
  return <RentScreen game={game} />;
}
