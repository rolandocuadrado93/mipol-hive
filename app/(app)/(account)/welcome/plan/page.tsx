import { pageTitle } from "@/i18n/server";
import { ChoosePlanScreen } from "./screen";

export const generateMetadata = pageTitle("plan");

export default function Page() {
  return <ChoosePlanScreen />;
}
