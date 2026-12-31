import { redirect } from "next/navigation";
import { AccountGate } from "@/components/account-gate";
import { getUser } from "@/data/auth";

/** Every page in this folder needs a session. (account) is only for grouping: it is not in the address. */
export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  if (!(await getUser())) redirect("/login");
  return <AccountGate>{children}</AccountGate>;
}
