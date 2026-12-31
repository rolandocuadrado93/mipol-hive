import { getWanted } from "@/data/account";
import { pageTitle } from "@/i18n/server";
import { FirstGamesScreen } from "./screen";

export const generateMetadata = pageTitle("firstGames");

export default async function Page() {
  return <FirstGamesScreen wanted={await getWanted()} />;
}
