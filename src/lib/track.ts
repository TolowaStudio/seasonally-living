"use client";

// Browser entry for conversions. Fan-out logic lives in conversion-fanout.ts (also tested under plain node).
import { CONVERSION_NAMES, tracking, type ConversionName } from "./tracking-config.ts";
import { newConversionEventId, trackConversionOnWindow, type TrackProps } from "./conversion-fanout.ts";

export type { ConversionName, TrackProps };
export { CONVERSION_NAMES, newConversionEventId };

export function trackConversion(name: ConversionName, props: TrackProps = {}): string {
  return trackConversionOnWindow(
    name,
    props,
    typeof window !== "undefined" ? (window as Parameters<typeof trackConversionOnWindow>[2]) : undefined,
  );
}

const readCookie = (n: string) => {
  try {
    return document.cookie.split("; ").find((c) => c.startsWith(n + "="))?.slice(n.length + 1);
  } catch {
    return undefined;
  }
};

/** Browser identifiers Meta uses to match a server-side event to the click (`_fbp`, `_fbc`, or a `fbclid` in the URL). */
export function getMetaBrowserIds(): { fbp?: string; fbc?: string } {
  if (typeof document === "undefined" || !tracking.metaPixelId) return {};
  const fbp = readCookie("_fbp");
  let fbc = readCookie("_fbc");
  if (!fbc) {
    const id = new URLSearchParams(window.location.search).get("fbclid");
    if (id && fbp) fbc = `fb.1.${Date.now()}.${id}`;
  }
  return { fbp, fbc };
}