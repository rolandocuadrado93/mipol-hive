import { pageTitle } from "@/i18n/server";
import { PrivacyScreen } from "./screen";

export const generateMetadata = pageTitle("privacy");

export default function Page() {
  return <PrivacyScreen />;
}
