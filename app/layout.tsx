import type { Metadata, Viewport } from "next";
import "@fontsource-variable/baloo-2";
import "@fontsource/lilita-one";
import "@fontsource/luckiest-guy";
import { ShopProvider } from "@/components/shop-provider";
import { getUser } from "@/data/auth";
import { getShop } from "@/data/shop";
import { dictionaries } from "@/i18n/config";
import { I18nProvider } from "@/i18n/provider";
import { getLocale } from "@/i18n/server";
import "./globals.css";

export const viewport: Viewport = { themeColor: "#fff8eb" };

export async function generateMetadata(): Promise<Metadata> {
  const t = dictionaries[await getLocale()];
  return {
    title: { default: `MIPOL HIVE · ${t.tagline}`, template: "%s · MIPOL HIVE" },
    description: t.siteDescription,
  };
}

/** Wraps every page. It runs on the server: it reads the language, the shop and the user, and hands them down. */
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [locale, shop, user] = await Promise.all([getLocale(), getShop(), getUser()]);
  return (
    <html lang={locale}>
      <body>
        <I18nProvider initialLocale={locale}>
          <ShopProvider shop={shop} user={user}>{children}</ShopProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
