const { BETTER_AUTH_URL, VERCEL_PROJECT_PRODUCTION_URL } = process.env;

/** Our own address. In Vercel it is known without configuring anything. */
export const siteURL = BETTER_AUTH_URL ?? (VERCEL_PROJECT_PRODUCTION_URL ? `https://${VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");
