import { NextResponse } from "next/server";
import { mailConfigured } from "@/lib/mail";
import { leadStoreConfigured } from "@/lib/lead-store";
import { signingAvailable } from "@/lib/tokens";
import { audienceChoice } from "@/lib/audience-config";
import { getSiteUrl } from "@/lib/site";

// GET /api/health: uptime checks (TS-4978) and post-deploy checks (docs/deploy.md).
// Says which pieces are configured, never their values. 503 when leads could be lost (neither Twenty nor mail set),
// and "complete": false when any launch secret is missing (the uptime check matches on "complete":true).
// checks.list is true only when confirmed newsletter signups go to Kit or Brevo with no config error (SL-147).
// It reads the env only: it does not prove the provider accepts the key.
export const dynamic = "force-dynamic";

export function GET() {
  const audience = audienceChoice(process.env);
  const list = (audience.kind === "kit" || audience.kind === "brevo") && audience.errors.length === 0;
  const checks = { mail: mailConfigured(), crm: leadStoreConfigured(), noteSigning: signingAvailable(), list };
  const ok = checks.mail || checks.crm; // can take a lead at all
  const complete = checks.mail && checks.crm && checks.noteSigning && checks.list; // everything launch needs
  return NextResponse.json(
    { ok, complete, checks, listProvider: audience.kind, siteUrl: getSiteUrl(), revision: process.env.K_REVISION ?? "local" },
    { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } },
  );
}
