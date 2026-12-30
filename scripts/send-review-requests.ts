// SL-145: the day-7 review request sender (SL-34). OFF: nothing schedules it, and by default it only prints counts.
//
//   node --experimental-strip-types scripts/send-review-requests.ts <list.csv> [--send] [--ledger <file>]
//
// The list is a CSV with the header: email, first name, purchase, delivery date (YYYY-MM-DD). It and the ledger
// are customer data: keep both out of this repo.
//
// Sending needs BOTH --send and REVIEW_REQUEST_SEND_ENABLED=1. The switch is deliberately set nowhere; turning it
// on waits on SL-34 (Cam's wording OK and the delivery list).
//
// Env: TWENTY_API_URL + TWENTY_API_KEY (the client's own workspace; needed even for counts, because suppressed
// addresses are read from it), and for sending BREVO_API_KEY (+ LEAD_FROM_EMAIL, LEAD_TO_EMAIL for reply-to).
//
// The ledger records a hash of each address BEFORE its email goes out, so a crash or timeout can skip a buyer
// but never mail them twice. It is a local file: always send from the same machine, or pass the same --ledger.
import { createHash } from "node:crypto";
import { appendFileSync, closeSync, existsSync, mkdirSync, openSync, readFileSync, rmSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { reviewRequestEmail } from "../src/content/review-requests.ts";
import { SETTINGS } from "../src/content/settings.ts";
import { CANONICAL_ORIGIN } from "../src/lib/hosts.ts";
import { leadStoreProblem } from "../src/lib/lead-store.ts";
import { mailConfigured, sendMail, staffRecipients } from "../src/lib/mail.ts";

export const SEND_SWITCH = "REVIEW_REQUEST_SEND_ENABLED";
export const REVIEW_URL = `${CANONICAL_ORIGIN}/review`;
export const DAYS_AFTER_DELIVERY = 7;
const DEFAULT_LEDGER = join(homedir(), ".local/state/seasonally-living/review-requests.ledger");

type Buyer = { email: string; firstName: string; purchase: string; delivered: string };
export type Counts = { due: number; alreadySent: number; suppressed: number; invalid: number; notYetDue: number; duplicate: number; sent: number; failed: number };

const normalize = (email: string) => email.trim().toLowerCase();
const hash = (email: string) => createHash("sha256").update(normalize(email)).digest("hex");

/** RFC 4180: quoted fields may hold commas, quotes ("") and line breaks. */
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  const src = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c !== '"') field += c;
      else if (src[i + 1] === '"') field += src[++i];
      else quoted = false;
    } else if (c === '"' && !field) quoted = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      rows.push([...row, field]);
      row = [];
      field = "";
    } else field += c;
  }
  if (quoted) throw new Error("delivery list: unclosed quote");
  if (field || row.length) rows.push([...row, field]);
  return rows.filter((r) => r.some((f) => f.trim()));
}

/** Days since the epoch for a real YYYY-MM-DD date, else NaN. */
function dayNumber(date: string): number {
  const ms = /^\d{4}-\d{2}-\d{2}$/.test(date) ? Date.parse(`${date}T00:00:00Z`) : NaN;
  return !Number.isNaN(ms) && new Date(ms).toISOString().startsWith(date) ? ms / 86_400_000 : NaN;
}

/** Valid buyers, and how many rows were unusable. A missing column stops the run. */
export function readList(text: string): { buyers: Buyer[]; invalid: number } {
  const [header, ...rows] = parseCsv(text);
  const names = (header ?? []).map((h) => h.toLowerCase().replace(/[^a-z]/g, ""));
  const column = ["email", "firstname", "purchase", "deliverydate"].map((n) => names.indexOf(n));
  if (column.includes(-1)) throw new Error("delivery list: header must be email, first name, purchase, delivery date");
  const buyers: Buyer[] = [];
  let invalid = 0;
  for (const row of rows) {
    const [email, firstName, purchase, delivered] = column.map((c) => (row[c] ?? "").trim());
    if (row.length === names.length && /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/.test(email) && !Number.isNaN(dayNumber(delivered))) {
      buyers.push({ email, firstName, purchase, delivered });
    } else invalid++;
  }
  return { buyers, invalid };
}

type Person = { emailSuppressed?: unknown; emails?: { primaryEmail?: string | null; additionalEmails?: string[] | null } };

/** Every address of every person marked emailSuppressed. Throws on anything short of a complete, clean read. */
export async function readSuppressed(): Promise<Set<string>> {
  const problem = leadStoreProblem();
  if (problem) throw new Error(`suppression read: ${problem} (TWENTY_API_URL and the Seasonally Living TWENTY_API_KEY are required)`);
  const base = process.env.TWENTY_API_URL!.trim().replace(/\/$/, "");
  const headers = { Authorization: `Bearer ${process.env.TWENTY_API_KEY!.trim()}` };
  const out = new Set<string>();
  let cursor = "";
  for (;;) {
    const url = `${base}/rest/people?limit=60&depth=0&filter=${encodeURIComponent("emailSuppressed[eq]:true")}${cursor ? `&starting_after=${encodeURIComponent(cursor)}` : ""}`;
    const res = await fetch(url, { headers, signal: AbortSignal.timeout(10_000) });
    if (!res.ok) throw new Error(`suppression read failed: ${res.status}`);
    const json = (await res.json()) as { data?: { people?: Person[] }; pageInfo?: { hasNextPage?: boolean; endCursor?: string } };
    const people = json.data?.people;
    if (!Array.isArray(people) || typeof json.pageInfo?.hasNextPage !== "boolean") throw new Error("suppression read failed: unexpected response");
    for (const p of people) {
      // A server that ignored the filter would hand back unmarked people: don't trust such a read.
      if (p.emailSuppressed !== true) throw new Error("suppression read failed: the emailSuppressed filter was not applied");
      for (const e of [p.emails?.primaryEmail, ...(p.emails?.additionalEmails ?? [])]) if (e) out.add(normalize(e));
    }
    if (!json.pageInfo.hasNextPage) return out;
    if (!json.pageInfo.endCursor || json.pageInfo.endCursor === cursor) throw new Error("suppression read failed: paging did not advance");
    cursor = json.pageInfo.endCursor;
  }
}

/** Ledger lines are "sent <hash>" or "released <hash>" (the provider refused it, so it may be tried again). */
function readLedger(path: string): Set<string> {
  const sent = new Set<string>();
  if (!existsSync(path)) return sent;
  for (const line of readFileSync(path, "utf8").split("\n")) {
    if (!line) continue;
    const m = line.match(/^(sent|released) ([0-9a-f]{64})$/);
    if (!m) throw new Error(`ledger ${path} is damaged; nothing sent`);
    if (m[1] === "sent") sent.add(m[2]);
    else sent.delete(m[2]);
  }
  return sent;
}

export async function main(argv: string[], now = new Date(), log: (line: string) => void = console.log): Promise<Counts> {
  let send = false;
  let ledger = DEFAULT_LEDGER;
  const files: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--send") send = true;
    else if (argv[i] === "--ledger" && argv[i + 1] && !argv[i + 1].startsWith("--")) ledger = argv[++i];
    else if (argv[i].startsWith("--")) throw new Error(`unknown or incomplete option ${argv[i]}`);
    else files.push(argv[i]);
  }
  if (files.length !== 1) throw new Error("usage: send-review-requests.ts <list.csv> [--send] [--ledger <file>]");
  const live = send && process.env[SEND_SWITCH] === "1";
  if (live && !mailConfigured()) throw new Error("BREVO_API_KEY is required to send; nothing sent");

  // One sending run at a time, so two can't both read the ledger before either writes it.
  const lock = `${ledger}.lock`;
  if (live) {
    mkdirSync(dirname(ledger), { recursive: true });
    try {
      closeSync(openSync(lock, "wx"));
    } catch {
      throw new Error(`cannot create ${lock}: another run is sending, or one crashed (delete the file if none is running); nothing sent`);
    }
  }
  try {
    const { buyers, invalid } = readList(readFileSync(files[0], "utf8"));
    const suppressed = await readSuppressed();
    const sent = readLedger(ledger);
    const today = dayNumber(new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(now));
    const counts: Counts = { due: 0, alreadySent: 0, suppressed: 0, invalid, notYetDue: 0, duplicate: 0, sent: 0, failed: 0 };
    const due = new Map<string, Buyer>();
    for (const b of buyers) {
      const id = hash(b.email);
      if (suppressed.has(normalize(b.email))) counts.suppressed++;
      else if (sent.has(id)) counts.alreadySent++;
      else if (today - dayNumber(b.delivered) < DAYS_AFTER_DELIVERY) counts.notYetDue++;
      else if (due.has(id)) counts.duplicate++;
      else due.set(id, b);
    }
    counts.due = due.size;

    if (live) {
      for (const [id, b] of due) {
        const mail = reviewRequestEmail({ firstName: b.firstName, purchase: b.purchase, reviewUrl: REVIEW_URL, phoneDisplay: SETTINGS.phoneDisplay });
        appendFileSync(ledger, `sent ${id}\n`);
        const res = await sendMail({ to: b.email, ...mail, replyTo: staffRecipients()[0] });
        if (res.ok) {
          counts.sent++;
          continue;
        }
        // A 4xx means the provider did not take it. Anything else is unknown, so the claim stays.
        if (res.status && res.status >= 400 && res.status < 500) appendFileSync(ledger, `released ${id}\n`);
        counts.failed++;
        break; // a bad key or a spent daily allowance would fail every remaining one
      }
    }

    log(`due ${counts.due}, already sent ${counts.alreadySent}, suppressed ${counts.suppressed}, invalid ${counts.invalid}, not yet due ${counts.notYetDue}, duplicate ${counts.duplicate}`);
    if (live) log(`sent ${counts.sent}, failed ${counts.failed}, not attempted ${counts.due - counts.sent - counts.failed}`);
    else log(`Nothing sent. Sending needs both --send and ${SEND_SWITCH}=1.`);
    return counts;
  } finally {
    if (live) rmSync(lock, { force: true });
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if ((await main(process.argv.slice(2))).failed) process.exitCode = 1;
}
