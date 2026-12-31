/** The date in the shop, as "2026-12-31". The server may be in another time zone, so we name ours. */
export const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(new Date());
