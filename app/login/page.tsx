import { redirect } from "next/navigation";
import { getUser, signInOptions } from "@/data/auth";
import { pageTitle } from "@/i18n/server";
import { LoginScreen } from "./screen";

export const generateMetadata = pageTitle("login");

export default async function Page() {
  const user = await getUser();
  if (user && !user.isGuest) redirect("/home");
  return <LoginScreen hasGoogle={signInOptions.hasGoogle} />;
}
