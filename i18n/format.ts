import type { Locale } from "@/rules/types";

const region = { en: "en-US", es: "es-ES" } as const;

export function formatters(locale: Locale) {
  const date = (options: Intl.DateTimeFormatOptions) => (value: string) =>
    new Intl.DateTimeFormat(region[locale], { ...options, timeZone: "UTC" }).format(new Date(`${value}T00:00:00Z`));
  const weekday = date({ weekday: "long", month: "long", day: "numeric" });
  const month = date({ month: "long", year: "numeric" });
  const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
  return {
    /** €17.90 in English, 17,90 € in Spanish. */
    money: (amount: number) => {
      const value = amount === 0 ? "0" : amount.toFixed(2);
      return locale === "es" ? `${value.replace(".", ",")} €` : `€${value}`;
    },
    number: (value: number) => (locale === "es" ? String(value).replace(".", ",") : String(value)),
    dayAndMonth: date({ month: "long", day: "numeric" }),
    fullDay: (value: string) => capitalize(weekday(value)),
    monthAndYear: (value: string) => capitalize(month(value)),
    /** "Azul, Catan and Dixit" */
    list: (items: string[]) => new Intl.ListFormat(region[locale], { type: "conjunction" }).format(items),
  };
}
