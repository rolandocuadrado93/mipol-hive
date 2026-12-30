import { pageTitle } from "@/i18n/server";
import { LoginScreen } from "./screen";

export const generateMetadata = pageTitle("login");

export default function Page() {
  return <LoginScreen />;
}
