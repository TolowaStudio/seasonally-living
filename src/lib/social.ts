export const SOCIAL_HOSTS: Record<string, string> = { facebook: "facebook.com", instagram: "instagram.com" };

/** https and apex/www host only. Shared by the footer and JSON-LD sameAs. */
export function onPlatform(name: string, url: string) {
  try {
    const u = new URL(url);
    const h = u.hostname.toLowerCase();
    const host = SOCIAL_HOSTS[name];
    return u.protocol === "https:" && (h === host || h === "www." + host);
  } catch {
    return false;
  }
}
