// Visit auto-ack send path (importable from check scripts — no Next.js).

import { visitAckEmail } from "./visit-ack-email.ts";

export type VisitAckMailPayload = { to: string; subject: string; text: string; html: string };
export type VisitAckMailResult = { ok: boolean; skipped?: boolean; status?: number };

/** Sends the visitor acknowledgment for a non-feedback visit; no-op for feedback, notes, or missing email. */
export async function maybeSendVisitAck(args: {
  kind: "visit" | "note";
  feedback: boolean;
  email: string | null;
  name: string;
  rid: string;
  isProd: boolean;
  bookingUrl: string | undefined;
  sendMail: (msg: VisitAckMailPayload) => Promise<VisitAckMailResult>;
  logWarn?: (line: string) => void;
}): Promise<void> {
  if (args.kind !== "visit" || args.feedback || !args.email) return;
  const m = visitAckEmail({ name: args.name || undefined, bookingUrl: args.bookingUrl });
  const ack = await args.sendMail({ to: args.email, subject: m.subject, text: m.text, html: m.html });
  const ackOk = ack.ok || (!!ack.skipped && !args.isProd);
  if (!ackOk) {
    const line = JSON.stringify({ event: "lead.visit_ack_failed", rid: args.rid, status: ack.status });
    (args.logWarn ?? ((s: string) => console.warn(s)))(line);
  }
}