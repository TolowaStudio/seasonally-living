/** Optional external calendar link (Google Calendar appointment schedule, Cal.com, etc.). */

export function publicBookingUrl(): string | undefined {
  const raw = process.env.NEXT_PUBLIC_BOOKING_URL?.trim();
  if (!raw) return undefined;
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:" && u.protocol !== "http:") return undefined;
    return u.toString();
  } catch {
    return undefined;
  }
}