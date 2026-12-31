import { notFound } from "next/navigation";
import { getPendingReturns } from "@/data/account";
import { pageTitle } from "@/i18n/server";
import { ReturnsScreen } from "./screen";

export const generateMetadata = pageTitle("store");

export default async function Page() {
  const pending = await getPendingReturns();
  if (!pending) notFound(); // only the store and guests can open the dashboard
  return <ReturnsScreen pending={pending} />;
}
