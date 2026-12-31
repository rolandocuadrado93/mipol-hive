// Remembers, for one hour, the game someone wanted when we asked them to create an account.
import type { Wanted } from "@/rules/types";

export const wantedCookie = "wanted";

export function parseWanted(text: string | undefined): Wanted | null {
  const [reason, slug] = text?.split(".") ?? [];
  return slug && (reason === "rent" || reason === "notify") ? { slug, reason } : null;
}

export function rememberWanted({ slug, reason }: Wanted) {
  document.cookie = `${wantedCookie}=${reason}.${slug}; path=/; max-age=3600; samesite=lax`;
}

export function forgetWanted() {
  document.cookie = `${wantedCookie}=; path=/; max-age=0`;
}
