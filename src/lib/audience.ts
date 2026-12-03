// Audience provider adapter: where confirmed note subscribers live.
//
//   AudienceProvider            the interface the rest of the site talks to
//   KitAudience                 Kit (newsletter list), active when KIT_API_KEY is set (KIT_TAG_ID optional)
//   BrevoAudience               Brevo contacts list, for AUDIENCE_PROVIDER=brevo with BREVO_API_KEY + BREVO_LIST_ID
//   LogOnlyAudience             default when none is set: logs a structured line and stores nothing.
//                               The staff email still goes out, so nobody is lost.
//   GhostAudience (stub)        Ghost is a pending money decision (TOL-2896). Documented below, not wired.
//
// Subscribe is only ever called AFTER the person clicks the signed double opt-in link.

import { redact } from "./mail";
import { tagOf } from "./text";

export type Subscriber = {
  email: string;
  name?: string;
  interests: string[]; // ids from lib/interests.ts
  source: string; // page path the signup came from
  guide?: string; // lead-magnet slug, if any
  consentText: string; // the exact wording shown at signup
  consentVersion: string;
  consentAt: string; // ISO time of the signup form submit
  confirmedAt: string; // ISO time of the opt-in link click
};

export type AudienceResult = { ok: boolean; provider: string; skipped?: boolean; error?: string };

export interface AudienceProvider {
  readonly name: string;
  subscribe(s: Subscriber): Promise<AudienceResult>;
  unsubscribe(email: string): Promise<AudienceResult>;
}

class LogOnlyAudience implements AudienceProvider {
  readonly name = "log-only";
  async subscribe(s: Subscriber): Promise<AudienceResult> {
    console.log(JSON.stringify({ event: "audience.subscribe", provider: this.name, stored: false, who: await tagOf(s.email), interests: s.interests, source: s.source, guide: s.guide, consentVersion: s.consentVersion, consentAt: s.consentAt, confirmedAt: s.confirmedAt }));
    return { ok: true, provider: this.name, skipped: true };
  }
  async unsubscribe(email: string): Promise<AudienceResult> {
    console.log(JSON.stringify({ event: "audience.unsubscribe", provider: this.name, stored: false, who: await tagOf(email) }));
    return { ok: true, provider: this.name, skipped: true };
  }
}

type Call = { ok: boolean; status?: number; json?: unknown; error?: string };

async function call(provider: string, url: string, method: string, headers: Record<string, string>, body?: unknown): Promise<Call> {
  try {
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json", Accept: "application/json", ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(10000),
    });
    const text = await res.text();
    if (!res.ok) {
      console.error(`audience: ${provider} error`, res.status, redact(text));
      return { ok: false, status: res.status, error: `${provider} ${res.status}` };
    }
    let json: unknown;
    try {
      json = text ? JSON.parse(text) : undefined;
    } catch {
      json = undefined;
    }
    return { ok: true, status: res.status, json };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "request failed" };
  }
}

/**
 * Kit (the newsletter list; Jake's mail stack is Brevo + Kit since 2026-12-02). Kit API v4, X-Kit-Api-Key.
 * We run our own double opt-in, so the subscriber is created already active. KIT_TAG_ID (optional) tags every
 * website signup so a Kit segment can target them; interests and consent are in the structured log and staff email.
 */
class KitAudience implements AudienceProvider {
  readonly name = "kit";
  private base = "https://api.kit.com/v4";
  constructor(private key: string, private tagId?: string) {}
  private h() {
    return { "X-Kit-Api-Key": this.key };
  }

  async subscribe(s: Subscriber): Promise<AudienceResult> {
    const r = await call(this.name, `${this.base}/subscribers`, "POST", this.h(), { email_address: s.email, first_name: s.name || undefined, state: "active" });
    let ok = r.ok;
    if (ok && this.tagId) {
      const t = await call(this.name, `${this.base}/tags/${encodeURIComponent(this.tagId)}/subscribers`, "POST", this.h(), { email_address: s.email });
      ok = t.ok;
    }
    console.log(JSON.stringify({ event: "audience.subscribe", provider: this.name, ok, who: await tagOf(s.email), interests: s.interests, source: s.source, guide: s.guide, consentVersion: s.consentVersion, consentAt: s.consentAt, confirmedAt: s.confirmedAt }));
    return ok ? { ok, provider: this.name } : { ok, provider: this.name, error: r.error ?? "tag failed" };
  }

  async unsubscribe(email: string): Promise<AudienceResult> {
    const found = await call(this.name, `${this.base}/subscribers?email_address=${encodeURIComponent(email)}`, "GET", this.h());
    const id = (found.json as { subscribers?: { id?: number | string }[] } | undefined)?.subscribers?.[0]?.id;
    // Not on the list at all counts as unsubscribed.
    const r = !found.ok ? found : id === undefined ? { ok: true } : await call(this.name, `${this.base}/subscribers/${id}/unsubscribe`, "POST", this.h(), {});
    console.log(JSON.stringify({ event: "audience.unsubscribe", provider: this.name, ok: r.ok, who: await tagOf(email) }));
    return r.ok ? { ok: true, provider: this.name } : { ok: false, provider: this.name, error: (r as Call).error };
  }
}

/**
 * Brevo contacts list, for a domain whose list lives in Brevo instead of Kit (AUDIENCE_PROVIDER=brevo, BREVO_LIST_ID).
 * Unsubscribe removes the contact from that list only.
 */
class BrevoAudience implements AudienceProvider {
  readonly name = "brevo";
  private base = "https://api.brevo.com/v3/contacts";
  constructor(private key: string, private listId: number) {}
  private h() {
    return { "api-key": this.key };
  }

  async subscribe(s: Subscriber): Promise<AudienceResult> {
    const r = await call(this.name, this.base, "POST", this.h(), { email: s.email, attributes: s.name ? { FIRSTNAME: s.name } : undefined, listIds: [this.listId], updateEnabled: true });
    console.log(JSON.stringify({ event: "audience.subscribe", provider: this.name, ok: r.ok, who: await tagOf(s.email), interests: s.interests, source: s.source, guide: s.guide, consentVersion: s.consentVersion, consentAt: s.consentAt, confirmedAt: s.confirmedAt }));
    return r.ok ? { ok: true, provider: this.name } : { ok: false, provider: this.name, error: r.error };
  }

  async unsubscribe(email: string): Promise<AudienceResult> {
    const r = await call(this.name, `${this.base}/${encodeURIComponent(email)}`, "PUT", this.h(), { unlinkListIds: [this.listId] });
    const ok = r.ok || r.status === 404; // not a contact = not on the list
    console.log(JSON.stringify({ event: "audience.unsubscribe", provider: this.name, ok, who: await tagOf(email) }));
    return ok ? { ok: true, provider: this.name } : { ok: false, provider: this.name, error: r.error };
  }
}

/**
 * GHOST ADAPTER STUB (TOL-2896: Ghost hosting is a pending money decision, so nothing here is live).
 * When approved, implement against the Ghost Admin API:
 *   POST {GHOST_URL}/ghost/api/admin/members/   (Authorization: Ghost <JWT signed from GHOST_ADMIN_API_KEY "id:secret">)
 *   body: { members: [{ email, name, labels: interests.map(i => ({ name: i })), subscribed: true,
 *           newsletters: [{ id }], note: `consent ${consentVersion} ${consentAt}` }] }
 *   unsubscribe: PUT /members/{id}/ with { newsletters: [] }
 * Ghost labels would give per-interest segmentation.
 * Select it with AUDIENCE_PROVIDER=ghost once implemented; until then this only logs.
 */
class GhostAudience implements AudienceProvider {
  readonly name = "ghost-stub";
  async subscribe(): Promise<AudienceResult> {
    console.error("audience: Ghost adapter is a stub (TOL-2896); subscriber not stored");
    return { ok: false, provider: this.name, error: "not implemented" };
  }
  async unsubscribe(): Promise<AudienceResult> {
    return { ok: false, provider: this.name, error: "not implemented" };
  }
}

const KNOWN_PROVIDERS = ["ghost", "brevo", "kit"];
let warned = false;
/** A misconfigured provider used to fall back silently. Say why once per process, then fall back. */
const configError = (note: string) => {
  if (warned) return;
  warned = true;
  console.error(JSON.stringify({ event: "audience.config_error", note }));
};

export function getAudience(): AudienceProvider {
  const provider = process.env.AUDIENCE_PROVIDER?.trim().toLowerCase() || undefined;
  if (provider && !KNOWN_PROVIDERS.includes(provider)) configError(`AUDIENCE_PROVIDER="${provider}" is not one of ${KNOWN_PROVIDERS.join(", ")}`);
  if (provider === "ghost") return new GhostAudience();
  const brevoKey = process.env.BREVO_API_KEY?.trim();
  const brevoList = Number(process.env.BREVO_LIST_ID);
  if (provider === "brevo") {
    if (brevoKey && Number.isInteger(brevoList) && brevoList > 0) return new BrevoAudience(brevoKey, brevoList);
    configError(!brevoKey ? "AUDIENCE_PROVIDER=brevo but BREVO_API_KEY is unset" : "AUDIENCE_PROVIDER=brevo but BREVO_LIST_ID is not a positive integer");
    return new LogOnlyAudience();
  }
  const kitKey = process.env.KIT_API_KEY?.trim();
  if (kitKey) return new KitAudience(kitKey, process.env.KIT_TAG_ID?.trim() || undefined);
  if (provider === "kit") configError("AUDIENCE_PROVIDER=kit but KIT_API_KEY is unset");
  return new LogOnlyAudience();
}
