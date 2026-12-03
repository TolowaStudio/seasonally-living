// Brevo transactional mail (src/lib/mail.ts): body shape, address parsing, and that a missing key sends nothing.
// Mocks fetch; no network.
import assert from "node:assert/strict";
import { brevoBody, parseAddress, sendMail, mailConfigured, BREVO_SEND_URL } from "../src/lib/mail.ts";

assert.deepEqual(parseAddress("Seasonally Living <noreply@seasonallyliving.com>"), { name: "Seasonally Living", email: "noreply@seasonallyliving.com" });
assert.deepEqual(parseAddress('"Sales Desk" <sales@seasonallyliving.com>'), { name: "Sales Desk", email: "sales@seasonallyliving.com" });
assert.deepEqual(parseAddress(" a@b.co "), { email: "a@b.co" });

delete process.env.LEAD_FROM_EMAIL;
const b = brevoBody({ to: ["a@b.co", "Bo <c@d.co>"], subject: "Hi", text: "t", html: "<p>t</p>", replyTo: "x@y.co", headers: { "List-Unsubscribe": "<https://x>" } });
assert.deepEqual(b.sender, { name: "Seasonally Living", email: "noreply@seasonallyliving.com" });
assert.deepEqual(b.to, [{ email: "a@b.co" }, { name: "Bo", email: "c@d.co" }]);
assert.equal(b.textContent, "t");
assert.equal(b.htmlContent, "<p>t</p>");
assert.deepEqual(b.replyTo, { email: "x@y.co" });
assert.deepEqual(b.headers, { "List-Unsubscribe": "<https://x>" });
const plain = brevoBody({ to: "a@b.co", subject: "s", text: "t" });
assert.ok(!("htmlContent" in plain) && !("replyTo" in plain) && !("headers" in plain), "optional fields omitted");

const calls: { url: string; init: RequestInit }[] = [];
const realFetch = globalThis.fetch;
const realLog = console.log;
globalThis.fetch = (async (url: string, init: RequestInit) => {
  calls.push({ url, init });
  return new Response('{"messageId":"<1@brevo>"}', { status: 201 });
}) as typeof fetch;
console.log = () => {};
try {
  delete process.env.BREVO_API_KEY;
  assert.equal(mailConfigured(), false);
  assert.deepEqual(await sendMail({ to: "a@b.co", subject: "s", text: "t" }), { ok: false, skipped: true });
  assert.equal(calls.length, 0, "no key, no request");

  process.env.BREVO_API_KEY = " test-key ";
  assert.equal(mailConfigured(), true);
  const r = await sendMail({ to: "a@b.co", subject: "s", text: "t" });
  assert.deepEqual(r, { ok: true, status: 201 });
  assert.equal(calls[0].url, BREVO_SEND_URL);
  assert.equal((calls[0].init.headers as Record<string, string>)["api-key"], "test-key");
  assert.equal(JSON.parse(String(calls[0].init.body)).subject, "s");
} finally {
  globalThis.fetch = realFetch;
  console.log = realLog;
  delete process.env.BREVO_API_KEY;
}
console.log("check-mail: ok");
