import { NextRequest, NextResponse } from "next/server";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { mailConfigured, sendMail, staffRecipients } from "@/lib/mail";
import { cleanEmail, multiLine, oneLine } from "@/lib/text";
import { parseScore } from "@/lib/post-purchase";

// POST /api/score (SL-74): private 1-10 score from the post-delivery email. Goes to staff only.
// It never gates the public review: the success page shows the same Google link for every score.
const MAX_BODY = 5_000;
const fail = (status: number, code: string, error: string, headers?: Record<string, string>) =>
  NextResponse.json({ success: false, error, code }, { status, headers });

export async function POST(req: NextRequest) {
  const byIp = rateLimit(`score-ip:${clientIp(req.headers)}`, 6, 10 * 60_000);
  if (!byIp.ok) return fail(429, "rate_limited", "Too many requests. Please call (509) 667-8833.", { "Retry-After": String(byIp.retryAfter) });
  if (!rateLimit("score-global", 200, 60 * 60_000).ok) return fail(429, "rate_limited", "Please call (509) 667-8833.", { "Retry-After": "600" });

  let d: Record<string, unknown>;
  try {
    const raw = await req.text();
    if (raw.length > MAX_BODY) return fail(413, "too_large", "Request too large");
    d = JSON.parse(raw);
  } catch {
    return fail(400, "bad_json", "Invalid request");
  }
  if (!d || typeof d !== "object" || Array.isArray(d)) return fail(400, "bad_json", "Invalid request");
  if (typeof d.sl_hp === "string" && d.sl_hp.trim()) return NextResponse.json({ success: true }); // bot

  const score = parseScore(d.score);
  if (score === null) return fail(400, "bad_score", "Please pick a number from 1 to 10");
  const ref = oneLine(d.ref, 40);
  const comment = multiLine(d.comment, 2000);
  const emailRaw = oneLine(d.email, 254);
  const email = cleanEmail(d.email);
  if (emailRaw && !email) return fail(400, "bad_email", "That email doesn't look right");

  console.log(JSON.stringify({ event: "score.received", score, hasRef: !!ref, hasComment: !!comment, ts: new Date().toISOString() }));

  if (mailConfigured()) {
    const r = await sendMail({
      to: staffRecipients(),
      subject: `Customer score ${score}/10${ref ? ` (ref ${ref})` : ""}`,
      text: [
        `Private 1-10 score from the post-delivery email: ${score}/10`,
        `Reference (unverified, from the link): ${ref || "-"}`,
        `Reply-to: ${email || "-"}`,
        "",
        comment || "(no comment)",
        "",
        "This person is shown the same public review link whatever they scored. The score is not a filter.",
      ].join("\n"),
      ...(email ? { replyTo: email } : {}),
    });
    if (!r.ok && !r.skipped) return fail(502, "mail_failed", "We couldn't save that. Please call (509) 667-8833.");
  } else if (process.env.NODE_ENV === "production") {
    return fail(503, "not_configured", "Please call (509) 667-8833.");
  }
  return NextResponse.json({ success: true });
}
