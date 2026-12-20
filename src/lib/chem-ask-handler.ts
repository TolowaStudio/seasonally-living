// SL-71: request handler for POST /api/spa-care/ask, kept free of Next imports so scripts can drive it directly.
// Retrieval only (no model call, no cost, nothing sent to a third party). Nothing about the question is stored.
import { askChemicalKb } from "./chem-qa.ts";
import { clientIp, rateLimit } from "./rate-limit.ts";

export const MAX_BODY_BYTES = 2_000;
export const IP_LIMIT = 20;
export const IP_WINDOW_MS = 10 * 60_000;
export const GLOBAL_LIMIT = 600;
export const GLOBAL_WINDOW_MS = 60 * 60_000;
const CALL = "(509) 667-8833";

const fail = (status: number, code: string, error: string, headers?: Record<string, string>) =>
  Response.json({ success: false, error, code }, { status, headers });

export async function handleAsk(req: Request): Promise<Response> {
  const byIp = rateLimit(`chem-ip:${clientIp(req.headers)}`, IP_LIMIT, IP_WINDOW_MS);
  if (!byIp.ok) return fail(429, "rate_limited", `Too many questions. Please call ${CALL}.`, { "Retry-After": String(byIp.retryAfter) });
  const global = rateLimit("chem-global", GLOBAL_LIMIT, GLOBAL_WINDOW_MS);
  if (!global.ok) return fail(429, "rate_limited", `Please call ${CALL}.`, { "Retry-After": String(global.retryAfter) });
  let body: { question?: unknown };
  try {
    const raw = await req.text();
    if (new TextEncoder().encode(raw).length > MAX_BODY_BYTES) return fail(413, "too_large", "Question too long");
    body = JSON.parse(raw);
  } catch {
    return fail(400, "bad_json", "Invalid request");
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) return fail(400, "bad_json", "Invalid request");
  return Response.json({ success: true, result: askChemicalKb(body.question) });
}
