import { RequireAccount } from "@/components/require-account";

/** Every page in this folder needs an account. (account) is only for grouping: it is not in the address. */
export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return <RequireAccount>{children}</RequireAccount>;
}
