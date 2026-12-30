import { pageTitle } from "@/i18n/server";
import { AddressesScreen } from "./screen";

export const generateMetadata = pageTitle("addresses");

export default function Page() {
  return <AddressesScreen />;
}
