import { PushNotification } from "@/components/alerts";
import { Nav } from "@/components/nav";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="app">
      <Nav />
      <PushNotification />
      {children}
    </div>
  );
}
