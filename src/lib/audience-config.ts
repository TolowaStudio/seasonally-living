// Which newsletter provider the env selects, and what is wrong with the env if anything (TS-5169).
// Pure and import-free so scripts/check-config-errors.ts can test it under plain node.

export type AudienceKind = "ghost" | "brevo" | "kit" | "log-only";
export type AudienceChoice = { kind: AudienceKind; brevoList?: number; errors: string[] };

export const KNOWN_PROVIDERS = ["ghost", "brevo", "kit"] as const;

type Env = Record<string, string | undefined>;

export function audienceChoice(env: Env): AudienceChoice {
  const errors: string[] = [];
  const provider = env.AUDIENCE_PROVIDER?.trim().toLowerCase() || undefined;
  if (provider && !(KNOWN_PROVIDERS as readonly string[]).includes(provider)) {
    errors.push(`AUDIENCE_PROVIDER="${provider}" is not one of ${KNOWN_PROVIDERS.join(", ")}`);
  }
  if (provider === "ghost") return { kind: "ghost", errors };

  if (provider === "brevo") {
    const key = env.BREVO_API_KEY?.trim();
    const list = Number(env.BREVO_LIST_ID);
    if (key && Number.isInteger(list) && list > 0) return { kind: "brevo", brevoList: list, errors };
    if (!key) errors.push("AUDIENCE_PROVIDER=brevo but BREVO_API_KEY is unset");
    if (!(Number.isInteger(list) && list > 0)) errors.push("AUDIENCE_PROVIDER=brevo but BREVO_LIST_ID is not a positive integer");
    return { kind: "log-only", errors };
  }

  if (env.KIT_API_KEY?.trim()) return { kind: "kit", errors };
  if (provider === "kit") errors.push("AUDIENCE_PROVIDER=kit but KIT_API_KEY is unset");
  else if (provider) errors.push("no KIT_API_KEY to fall back to, so newsletter signups are only logged");
  else errors.push("no KIT_API_KEY set, so confirmed newsletter subscribers are only logged and join no list (SL-102)");
  return { kind: "log-only", errors };
}
