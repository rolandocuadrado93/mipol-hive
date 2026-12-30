import { pageTitle } from "@/i18n/server";
import { RegisterScreen } from "./screen";

export const generateMetadata = pageTitle("register");

export default function Page() {
  return <RegisterScreen />;
}
