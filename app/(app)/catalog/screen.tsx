"use client";
import { useState } from "react";
import { GameCard } from "@/components/game";
import { Icon } from "@/components/icon";
import { SectionHeader } from "@/components/nav";
import { useShop } from "@/components/shop-provider";
import { useI18n } from "@/i18n/provider";
import { searchGames, type Filter } from "@/rules/catalog";

const FILTERS: Filter[] = ["all", "plan", "family", "strategy", "party"];

export function CatalogScreen() {
  const { t } = useI18n();
  const { shop, plan } = useShop();
  const [text, setText] = useState("");
  const [chosen, setChosen] = useState<Filter>("all");
  const filter = chosen === "plan" && !plan ? "all" : chosen;
  const games = searchGames(shop.games, text, filter, plan);

  return (
    <main className="screen">
      <SectionHeader title={t.catalog.title} />
      <label className="search">
        <span className="sr">{t.catalog.search}</span>
        <Icon name="search" size={22} />
        <input className="field" type="search" placeholder={t.catalog.searchPlaceholder} value={text} onChange={(event) => setText(event.target.value)} />
      </label>
      <div className="filters" role="group" aria-label={t.catalog.filter}>
        {FILTERS.filter((one) => one !== "plan" || plan).map((one) => (
          <button key={one} type="button" aria-pressed={filter === one} onClick={() => setChosen(one)}>{t.catalog.filters[one]}</button>
        ))}
      </div>
      <p className="note" role="status">{t.catalog.count(games.length)}</p>
      <div className="grid">{games.map((game) => <GameCard key={game.slug} game={game} withDetails />)}</div>
      {games.length === 0 && <p className="empty">{t.catalog.empty}</p>}
    </main>
  );
}
