import { pageTitle } from "@/i18n/server";
import { FirstGamesScreen } from "./screen";

export const generateMetadata = pageTitle("firstGames");

export default function Page() {
  return <FirstGamesScreen />;
}
