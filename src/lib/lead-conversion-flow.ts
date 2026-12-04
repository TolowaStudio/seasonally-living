// Client lead conversion fan-out (no "use client" — testable from scripts/check-lead-conversion-tracking.ts).
import type { ConversionName } from "./tracking-config";

export type LeadConversionTrackCall = { name: ConversionName; props: Record<string, string | number | boolean> };

/** Meta fields sent with /api/lead so CAPI can de-duplicate against the pixel event. */
export function leadMetaPayload(eventId: string, fbp?: string, fbc?: string) {
  return { eventId, ...(fbp ? { fbp } : {}), ...(fbc ? { fbc } : {}) };
}

/** Conversion to record after /api/lead succeeds for a visit request (LeadForm / PreOwnedSellForm). */
export function visitLeadConversionAfterSuccess(input: {
  ok: boolean;
  success: boolean;
  eventId: string;
  unit?: string;
  interest: string;
  path: string;
  noteOptIn?: boolean;
}): LeadConversionTrackCall | null {
  if (!input.ok || !input.success) return null;
  const preowned = !!input.unit || input.interest === "pre-owned-supply";
  const name: ConversionName = preowned ? "preowned_inquiry" : "lead_submitted";
  const interest = input.unit ? "pre-owned" : input.interest;
  return {
    name,
    props: {
      event_id: input.eventId,
      interest,
      source: input.path,
      ...(input.noteOptIn !== undefined ? { note_opt_in: input.noteOptIn } : {}),
    },
  };
}

/** Conversion to record after /api/lead succeeds for a note signup. */
export function noteLeadConversionAfterSuccess(input: {
  ok: boolean;
  success: boolean;
  eventId: string;
  guide?: string;
  interests: string[];
  path: string;
}): LeadConversionTrackCall | null {
  if (!input.ok || !input.success) return null;
  return {
    name: "newsletter_signup",
    props: {
      event_id: input.eventId,
      ...(input.guide ? { guide: input.guide } : {}),
      interests: input.interests.join(","),
      source: input.path,
    },
  };
}