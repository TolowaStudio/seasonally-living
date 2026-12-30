// Run: node --experimental-strip-types scripts/check-review-requests-send.ts   (SL-145)
// The day-7 sender is off unless both --send and the env switch are set, mails a buyer once, skips suppressed
// addresses and stops when it can't read them. Mocks fetch; no network, nothing sent.
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { BREVO_SEND_URL } from "../src/lib/mail.ts";
import { WORKSPACE_ID } from "../src/lib/lead-store.ts";
import { main, readList, REVIEW_URL, SEND_SWITCH } from "./send-review-requests.ts";

type Body = { to: { email: string }[]; subject: string; textContent: string; htmlContent: string; replyTo?: { email: string } };

const mails: Body[] = [];
let mailStatus = 201;
let suppression: () => Response;
const people = (rows: unknown[], pageInfo: object = { hasNextPage: false }) => () => Response.json({ data: { people: rows }, pageInfo });
const marked = (primaryEmail: string, additionalEmails: string[] = []) => ({ emailSuppressed: true, emails: { primaryEmail, additionalEmails } });

globalThis.fetch = (async (url: string, init?: RequestInit) => {
  if (url === BREVO_SEND_URL) {
    mails.push(JSON.parse(String(init?.body)));
    return new Response("{}", { status: mailStatus });
  }
  assert.ok(url.startsWith("https://crm.test/rest/people?"), url);
  assert.ok(decodeURIComponent(url).includes("filter=emailSuppressed[eq]:true"), url);
  return suppression();
}) as typeof fetch;
console.error = () => {};

const claims = Buffer.from(JSON.stringify({ workspaceId: WORKSPACE_ID })).toString("base64url");
Object.assign(process.env, { TWENTY_API_URL: "https://crm.test", TWENTY_API_KEY: `x.${claims}.y`, BREVO_API_KEY: "test" });
delete process.env[SEND_SWITCH];
delete process.env.LEAD_TO_EMAIL;

const dir = mkdtempSync(join(tmpdir(), "sl-145-"));
const list = join(dir, "list.csv");
let n = 0;
const freshLedger = () => join(dir, `ledger-${n++}`);
const now = new Date("2026-12-30T20:00:00Z"); // 30 Dec in Wenatchee
writeFileSync(
  list,
  [
    "Email,First Name,Purchase,Delivery Date",
    'ann@example.com,Ann,"hot tub",2026-12-23', // exactly 7 days
    "bo@example.com,Bo,stove,2026-11-01",
    "BO@example.com,Bo,stove,2026-11-01", // same address again
    "new@example.com,Nia,spa,2026-12-24", // 6 days
    "no@example.com,Noa,spa,2026-11-01", // suppressed
    "alt@example.com,Al,spa,2026-11-01", // suppressed as a second address
    "not-an-email,X,spa,2026-11-01",
    "c@example.com,C,spa,2026-02-30",
  ].join("\r\n"),
);
suppression = people([marked("NO@example.com", ["alt@example.com"])]);

const run = async (args: string[]) => {
  const lines: string[] = [];
  const counts = await main([list, ...args], now, (l) => lines.push(l));
  return { counts, out: lines.join("\n") };
};

try {
  // No flag: counts only, no mail, no ledger.
  const ledger = freshLedger();
  const dry = await run(["--ledger", ledger]);
  assert.deepEqual(dry.counts, { due: 2, alreadySent: 0, suppressed: 2, invalid: 2, notYetDue: 1, duplicate: 1, sent: 0, failed: 0 });
  assert.match(dry.out, /due 2, already sent 0, suppressed 2, invalid 2/);
  assert.ok(!dry.out.includes("@"), "counts only, no addresses");
  assert.equal(mails.length, 0);
  assert.ok(!existsSync(ledger));

  // Either half of the switch alone sends nothing.
  await run(["--send", "--ledger", ledger]);
  process.env[SEND_SWITCH] = "1";
  await run(["--ledger", ledger]);
  assert.equal(mails.length, 0);
  assert.ok(!existsSync(ledger));

  // Both: one mail each to the due buyers, and the same request for everyone.
  assert.equal((await run(["--send", "--ledger", ledger])).counts.sent, 2);
  assert.deepEqual(mails.map((m) => m.to[0].email), ["ann@example.com", "bo@example.com"]);
  const same = (m: Body, name: string, what: string) => [m.subject, m.textContent, m.htmlContent].map((s) => s.replaceAll(`Hi ${name}`, "Hi _").replaceAll(`new ${what}`, "new _"));
  assert.deepEqual(same(mails[0], "Ann", "hot tub"), same(mails[1], "Bo", "stove"));
  assert.equal(REVIEW_URL, "https://www.seasonallyliving.com/review");
  for (const m of mails) assert.ok(m.textContent.includes(REVIEW_URL) && m.htmlContent.includes(`href="${REVIEW_URL}"`));
  assert.equal(mails[0].replyTo?.email, "sales@seasonallyliving.com", "the body asks buyers to reply");
  assert.ok(!readFileSync(ledger, "utf8").includes("@"), "the ledger holds no addresses");

  // The ledger stops a second send.
  const again = await run(["--send", "--ledger", ledger]);
  assert.equal(mails.length, 2);
  assert.equal(again.counts.alreadySent, 3);

  // Refused by the provider (4xx): stop, and try that buyer again next time. Unknown outcome (5xx): don't.
  for (const [status, retried] of [[429, 2], [500, 1]]) {
    const l = freshLedger();
    mails.length = 0;
    mailStatus = status;
    assert.equal((await run(["--send", "--ledger", l])).counts.failed, 1);
    assert.equal(mails.length, 1, "stops at the first failure");
    mailStatus = 201;
    assert.equal((await run(["--send", "--ledger", l])).counts.sent, retried);
  }

  // A damaged ledger or a held lock sends nothing.
  mails.length = 0;
  const bad = freshLedger();
  writeFileSync(bad, "garbage\n");
  await assert.rejects(run(["--send", "--ledger", bad]), /damaged/);
  const held = freshLedger();
  writeFileSync(`${held}.lock`, "");
  await assert.rejects(run(["--send", "--ledger", held]), /another run/);

  // A failed or untrustworthy suppression read stops the run.
  const failures: (() => Response)[] = [
    () => new Response("nope", { status: 500 }),
    () => new Response("no such field", { status: 400 }),
    () => Response.json({ data: {} }),
    people([{ emailSuppressed: false, emails: { primaryEmail: "a@b.co" } }]),
    people([], { hasNextPage: true }),
    () => {
      throw new Error("network down");
    },
  ];
  for (const f of failures) {
    suppression = f;
    await assert.rejects(run(["--send", "--ledger", freshLedger()]));
    await assert.rejects(run(["--ledger", freshLedger()]));
  }
  const key = process.env.TWENTY_API_KEY;
  process.env.TWENTY_API_KEY = `x.${Buffer.from('{"workspaceId":"other"}').toString("base64url")}.y`;
  await assert.rejects(run(["--send", "--ledger", freshLedger()]), /wrong_workspace/);
  process.env.TWENTY_API_KEY = key;
  assert.equal(mails.length, 0);
  assert.deepEqual(readdirSync(dir).filter((f) => f.endsWith(".lock")), [`${held.slice(dir.length + 1)}.lock`], "a run removes its own lock");

  // Suppression is paged through.
  let page = 0;
  suppression = () => (page++ ? people([marked("bo@example.com")])() : people([marked("ann@example.com")], { hasNextPage: true, endCursor: "c1" })());
  assert.equal((await run(["--ledger", freshLedger()])).counts.suppressed, 3);

  await assert.rejects(main(["--sned", list]), /unknown/);
  assert.throws(() => readList("email,name\n"), /header/);
  assert.deepEqual(readList('email,first name,purchase,delivery date\n"a@b.co","A","tub, ""big""",2026-01-01\n').buyers[0].purchase, 'tub, "big"');
} finally {
  rmSync(dir, { recursive: true, force: true });
}
console.log("check-review-requests-send: ok");
