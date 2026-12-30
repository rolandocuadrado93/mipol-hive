import { pageTitle } from "@/i18n/server";
import { CatalogScreen } from "./screen";

export const generateMetadata = pageTitle("catalog");

export default function Page() {
  return <CatalogScreen />;
}
