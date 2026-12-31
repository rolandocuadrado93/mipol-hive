"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "@/i18n/provider";
import { BellLink } from "./alerts";
import { Icon } from "./icon";
import { LanguageSwitch } from "./language-switch";
import { Logo } from "./logo";
import { useShop } from "./shop-provider";

const SECTIONS = [
  { href: "/home", key: "home", icon: "home" },
  { href: "/catalog", key: "catalog", icon: "search" },
  { href: "/my-games", key: "myGames", icon: "dice" },
  { href: "/profile", key: "profile", icon: "profile" },
] as const;

/** On phones, the bar at the bottom of the main sections. On wide screens, the header of every page. */
export function Nav() {
  const { t } = useI18n();
  const { user } = useShop();
  const path = usePathname();
  const current = SECTIONS.find((section) => path.startsWith(section.href))?.href ?? (path.startsWith("/games") ? "/catalog" : "");
  const isSection = SECTIONS.some((section) => section.href === path);

  return (
    <header className={isSection ? "nav" : "nav nav-hidden"}>
      <Link href={user ? "/home" : "/"} className="nav-logo"><Logo /></Link>
      {user && (
        <>
          <nav aria-label={t.nav.label}>
            {SECTIONS.map((section) => (
              <Link key={section.href} href={section.href} aria-current={current === section.href ? "page" : undefined}>
                <Icon name={section.icon} size={26} />
                <span>{t.nav[section.key]}</span>
              </Link>
            ))}
          </nav>
          <div className="nav-tools"><LanguageSwitch /><BellLink /></div>
        </>
      )}
      {!user && (
        <div className="visitor">
          <LanguageSwitch />
          <Link className="button button-secondary" href="/login">{t.landing.login}</Link>
          <Link className="button button-primary" href="/register">{t.landing.createAccount}</Link>
        </div>
      )}
    </header>
  );
}

export function BackLink({ href, children }: { href: string; children: string }) {
  return (
    <Link className="back" href={href}>
      <Icon name="back" size={22} />
      <span>{children}</span>
    </Link>
  );
}

/** Title of a main section. On phones it carries the bell, which on wide screens lives in the header. */
export function SectionHeader({ title }: { title: string }) {
  const { t } = useI18n();
  const { user } = useShop();
  return (
    <div className="section-header">
      {!user && <Link className="icon-button phone-only" href="/" aria-label={t.back}><Icon name="back" /></Link>}
      <h1 className="title-m">{title}</h1>
      {user && <div className="phone-only push-right"><BellLink /></div>}
    </div>
  );
}
