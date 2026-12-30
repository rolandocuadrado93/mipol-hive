import type { Locale } from "@/rules/types";
import { en, type Dictionary } from "./en";
import { es } from "./es";

export const dictionaries: Record<Locale, Dictionary> = { en, es };
export const defaultLocale: Locale = "en";
export const localeCookie = "locale";

export const isLocale = (value: unknown): value is Locale => value === "en" || value === "es";
