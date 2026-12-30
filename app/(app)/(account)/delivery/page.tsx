import { pageTitle } from "@/i18n/server";
import { DeliveryScreen } from "./screen";

export const generateMetadata = pageTitle("delivery");

export default function Page() {
  return <DeliveryScreen />;
}
