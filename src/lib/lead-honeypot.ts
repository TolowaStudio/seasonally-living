// Hidden anti-spam field name and helpers (SL-106). Importable from scripts/check-sl-106-honeypot.ts under plain node.
export const LEAD_HONEYPOT_FIELD = "sl_hp" as const;

export function honeypotFilled(body: Record<string, unknown>): boolean {
  const v = body[LEAD_HONEYPOT_FIELD];
  return typeof v === "string" && v.trim().length > 0;
}

/** Structured log line for Cloud Run when a submission trips the honeypot (no PII). */
export function logHoneypotDrop(body: { kind?: unknown }, honeypotValue: string): void {
  const kind = body.kind === "note" ? "note" : "visit";
  const len = honeypotValue.trim().length;
  console.log(
    JSON.stringify({
      event: "lead.honeypot_drop",
      kind,
      at: new Date().toISOString(),
      marker: `len:${Math.min(len, 99)}`,
    }),
  );
}