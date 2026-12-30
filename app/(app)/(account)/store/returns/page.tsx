import { pageTitle } from "@/i18n/server";
import { ReturnsScreen } from "./screen";

export const generateMetadata = pageTitle("store");

export default function Page() {
  return <ReturnsScreen />;
}
