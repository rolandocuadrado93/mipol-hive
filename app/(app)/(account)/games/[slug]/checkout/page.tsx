import { notFound } from "next/navigation";
import { getGame } from "@/data/shop";
import { pageTitle } from "@/i18n/server";
import { MAX_WEEKS } from "@/rules/catalog";
import { CheckoutScreen } from "./screen";

export const generateMetadata = pageTitle("payment");

export default async function Page({ params, searchParams }: PageProps<"/games/[slug]/checkout">) {
  const game = await getGame((await params).slug);
  if (!game) notFound();
  const weeks = Number((await searchParams).weeks ?? 1);
  if (!Number.isInteger(weeks) || weeks < 1 || weeks > MAX_WEEKS) notFound();
  return <CheckoutScreen game={game} weeks={weeks} />;
}
