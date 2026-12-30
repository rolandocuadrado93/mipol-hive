import { pageTitle } from "@/i18n/server";
import { MyGamesScreen } from "./screen";

export const generateMetadata = pageTitle("myGames");

export default function Page() {
  return <MyGamesScreen />;
}
