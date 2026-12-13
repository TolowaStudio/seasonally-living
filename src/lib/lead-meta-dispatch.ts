// Server-side Meta CAPI dispatch for accepted leads. No Next imports — scripts can test it under plain node.
import { sendMetaLead } from "./meta-capi.ts";
import { oneLine } from "./text.ts";

export type LeadMetaDispatchInput = {
  feedback: boolean;
  kind: "visit" | "note";
  rawEventId: unknown;
  rawFbp: unknown;
  rawFbc: unknown;
  email: string | null;
  phone: unknown;
  base: string;
  source: string;
  interests: string[];
  userAgent: string | null;
  clientIp: string;
};

function sourceUrlOf(base: string, source: string) {
  if (!source) return base;
  if (source.startsWith("http")) return source;
  return `${base}${source.startsWith("/") ? source : `/${source}`}`;
}

/** Fire-and-forget Meta CAPI after a lead is accepted. Returns the event id when a call was queued. */
export function dispatchLeadMetaCapi(input: LeadMetaDispatchInput): string | undefined {
  const capiEventId = oneLine(input.rawEventId, 100);
  if (!capiEventId || input.feedback) return undefined;
  void sendMetaLead({
    eventId: capiEventId,
    email: input.email ?? undefined,
    phone: oneLine(input.phone, 40) || undefined,
    sourceUrl: sourceUrlOf(input.base, input.source),
    userAgent: input.userAgent ?? undefined,
    clientIp: input.clientIp,
    fbp: oneLine(input.rawFbp, 200) || undefined,
    fbc: oneLine(input.rawFbc, 200) || undefined,
    interest: input.interests[0],
    eventName: input.kind === "note" ? "Subscribe" : "Lead",
  });
  return capiEventId;
}