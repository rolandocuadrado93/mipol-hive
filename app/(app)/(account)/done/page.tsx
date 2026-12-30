import { pageTitle } from "@/i18n/server";
import { DoneScreen } from "./screen";

export const generateMetadata = pageTitle("done");

export default function Page() {
  return <DoneScreen />;
}
