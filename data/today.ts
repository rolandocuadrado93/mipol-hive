/** The server may be in another time zone, so we name ours. "en-CA" writes dates as 2026-12-31. */
const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" });

/** The date in the shop, as "2026-12-31". */
export const today = () => day.format(new Date());

/** The same for a moment of Stripe, which counts seconds since 1970. */
export const dayOf = (seconds: number) => day.format(new Date(seconds * 1000));
