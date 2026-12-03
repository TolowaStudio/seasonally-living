// Single place that sends email: Brevo's transactional API (staff notifications, double opt-in, guides, welcome).
// Tolowa moved off Resend on 2026-12-02 (Jake): mail is Brevo for transactional sends and Kit for the newsletter
// list (src/lib/audience.ts). No imports, so scripts/check-mail.ts can test it under plain node.
//
// Runtime env (Phase -> Cloud Run env at deploy; never in the repo):
//   BREVO_API_KEY     a Brevo API key (v3) for an account with seasonallyliving.com authenticated as a sender domain
//   LEAD_FROM_EMAIL   "Seasonally Living <noreply@seasonallyliving.com>" (the address must be on that domain)
//   LEAD_TO_EMAIL     comma-separated staff recipients

export const BREVO_SEND_URL = "https://api.brevo.com/v3/smtp/email";

export const mailConfigured = () => !!process.env.BREVO_API_KEY?.trim();
export const fromAddress = () => process.env.LEAD_FROM_EMAIL || "Seasonally Living <noreply@seasonallyliving.com>";
export const staffRecipients = () =>
  (process.env.LEAD_TO_EMAIL || "sales@seasonallyliving.com").split(",").map((s) => s.trim()).filter(Boolean);

/** Error text from a provider can echo the recipient: keep the gist, drop addresses. */
export const redact = (t: string) => t.replace(/[^\s"'<>,;]+@[^\s"'<>,;]+/g, "[email]").slice(0, 200);

/** "Name <a@b.c>" or "a@b.c" -> Brevo's {name?, email}. */
export function parseAddress(s: string): { name?: string; email: string } {
  const m = s.trim().match(/^(.*?)\s*<([^>]+)>$/);
  if (!m) return { email: s.trim() };
  const name = m[1].trim().replace(/^"(.*)"$/, "$1");
  return name ? { name, email: m[2].trim() } : { email: m[2].trim() };
}

export type Mail = {
  to: string | string[];
  subject: string;
  text: string;
  html?: string;
  replyTo?: string;
  headers?: Record<string, string>;
};

export type MailResult = { ok: boolean; skipped?: boolean; status?: number };

/** The JSON body Brevo's /v3/smtp/email expects. */
export function brevoBody(m: Mail) {
  return {
    sender: parseAddress(fromAddress()),
    to: [m.to].flat().map((e) => parseAddress(e)),
    subject: m.subject,
    textContent: m.text,
    ...(m.html ? { htmlContent: m.html } : {}),
    ...(m.replyTo ? { replyTo: parseAddress(m.replyTo) } : {}),
    ...(m.headers && Object.keys(m.headers).length ? { headers: m.headers } : {}),
  };
}

/** Sends one email. With no BREVO_API_KEY it logs (outside production only) and reports skipped: nothing is sent. */
export async function sendMail(m: Mail): Promise<MailResult> {
  const key = process.env.BREVO_API_KEY?.trim();
  if (!key) {
    if (process.env.NODE_ENV !== "production") {
      console.log(`=== MAIL (dev, not sent) to ${[m.to].flat().join(", ")} ===\nSubject: ${m.subject}\n${m.text}`);
    }
    return { ok: false, skipped: true };
  }
  try {
    const res = await fetch(BREVO_SEND_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json", "api-key": key },
      body: JSON.stringify(brevoBody(m)),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) console.error("mail: brevo error", res.status, redact(await res.text()));
    return { ok: res.ok, status: res.status };
  } catch (err) {
    console.error("mail: send failed", err instanceof Error ? err.message : err);
    return { ok: false };
  }
}
