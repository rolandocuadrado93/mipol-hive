import { pageTitle } from "@/i18n/server";
import { HomeScreen } from "./screen";

export const generateMetadata = pageTitle("home");

export default function Page() {
  return <HomeScreen />;
}
