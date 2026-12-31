import { getWanted } from "@/data/account";
import { pageTitle } from "@/i18n/server";
import { ChoosePlanScreen } from "./screen";

export const generateMetadata = pageTitle("plan");

export default async function Page() {
  return <ChoosePlanScreen wantedSlug={(await getWanted())?.slug ?? null} />;
}
