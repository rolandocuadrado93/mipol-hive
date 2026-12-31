import { redirect } from "next/navigation";
import { getWanted } from "@/data/account";
import { getUser, signInOptions } from "@/data/auth";
import { pageTitle } from "@/i18n/server";
import { RegisterScreen } from "./screen";

export const generateMetadata = pageTitle("register");

export default async function Page() {
  const user = await getUser();
  if (user && !user.isGuest) redirect("/home");
  return <RegisterScreen hasGoogle={signInOptions.hasGoogle} wanted={user ? null : await getWanted()} />;
}
