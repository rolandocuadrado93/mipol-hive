import { pageTitle } from "@/i18n/server";
import { ProfileScreen } from "./screen";

export const generateMetadata = pageTitle("profile");

export default function Page() {
  return <ProfileScreen />;
}
