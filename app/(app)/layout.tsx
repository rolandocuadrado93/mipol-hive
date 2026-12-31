import { PushNotification } from "@/components/alerts";
import { HoneycombSides } from "@/components/honeycomb-sides";
import { KeepFresh } from "@/components/keep-fresh";
import { Nav } from "@/components/nav";
import { getUser } from "@/data/auth";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser();
  return (
    <div className="app">
      <HoneycombSides fixed />
      {user && <KeepFresh />}
      <Nav />
      <PushNotification />
      {children}
    </div>
  );
}
