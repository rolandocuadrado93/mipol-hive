import { pageTitle } from "@/i18n/server";
import { PlanPaymentScreen } from "./screen";

export const generateMetadata = pageTitle("payment");

export default function Page() {
  return <PlanPaymentScreen />;
}
