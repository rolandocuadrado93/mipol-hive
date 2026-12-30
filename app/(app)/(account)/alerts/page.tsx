import { pageTitle } from "@/i18n/server";
import { AlertsScreen } from "./screen";

export const generateMetadata = pageTitle("alerts");

export default function Page() {
  return <AlertsScreen />;
}
