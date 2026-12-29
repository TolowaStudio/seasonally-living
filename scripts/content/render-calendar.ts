// Calendar view for Cam (SL-141): weekly posts, season lead lines, local hooks and dated local events.
// Prints plain Markdown from src/content/calendar.ts. Nothing is drafted, sent or posted.
//
//   node --experimental-strip-types scripts/content/render-calendar.ts [--week YYYY-MM-DD] [--weeks N] [--out file.md]
//
// --week   a Monday (default: the coming Monday)
// --weeks  how many weeks to show, 1 to 53 (default 4)
// --out    write to a file instead of the screen
// --today  treat this day as today (default: today in Wenatchee). Ended events are never listed.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { LOCAL_HOOKS, SEASONS, WEEKLY_RHYTHM, eventsBetween, seasonOf, type Day, type Line, type LocalEvent, type Slot } from "../../src/content/calendar.ts";

const args = process.argv.slice(2);
const known = ["--week", "--weeks", "--out", "--today"];
for (let i = 0; i < args.length; i += 2) {
  if (!known.includes(args[i])) throw new Error(`Unknown option ${args[i]}. Options: ${known.join(", ")}`);
  if (args[i + 1] === undefined || args[i + 1].startsWith("--")) throw new Error(`${args[i]} needs a value`);
}
const opt = (name: string) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : undefined);

const addDays = (iso: string, n: number) => {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T12:00:00Z`)) && addDays(s, 0) === s;
const weekday = (iso: string) => new Date(`${iso}T12:00:00Z`).getUTCDay();
const nice = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

const today = opt("today") ?? new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(new Date());
if (!isDate(today)) throw new Error(`--today must be YYYY-MM-DD (got ${today})`);
const week = opt("week") ?? addDays(today, (8 - weekday(today)) % 7 || 7);
if (!isDate(week) || weekday(week) !== 1) throw new Error(`--week must be a Monday as YYYY-MM-DD (got ${week})`);
const weeks = Number(opt("weeks") ?? 4);
if (!Number.isInteger(weeks) || weeks < 1 || weeks > 53) throw new Error(`--weeks must be a whole number from 1 to 53 (got ${opt("weeks")})`);

const LINE_NAMES: Record<Line, string> = {
  "hot-tub": "hot tubs",
  "swim-spa": "swim spas",
  pool: "pools",
  "pre-owned": "pre-owned spas",
  "spa-care": "spa care",
  hearth: "stoves and fireplaces",
  venting: "venting",
  local: "local life",
};
const DAY_INDEX: Record<Day, number> = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };
const KINDS: Record<string, string> = { tip: "A practical tip", arrival: "A new arrival", "local-seasonal": "Local and seasonal", video: "A short video" };
const needs = (s: Slot) => (s.input === "arrival" ? "Details of what arrived" : s.input === "video" ? "A video, or what it shows" : "Nothing");

const eventLine = (e: LocalEvent) => {
  const when = e.start === e.end ? nice(e.start) : `${nice(e.start)} to ${nice(e.end)}`;
  return `- **${e.name}**, ${e.place}: ${when} ([organizer's page](${e.url}), checked ${nice(e.checked)})`;
};
const eventList = (from: string, to: string) => {
  const found = eventsBetween(from, to, today);
  return found.length ? found.map(eventLine).join("\n") : "- None listed.";
};

const last = addDays(week, weeks * 7 - 1);
let md = `# Seasonally Living content calendar

${nice(week)} to ${nice(last)}. Made ${nice(today)}. This is a plan: nothing here has been written or posted.

Event dates come from each organizer's page. Plans can change, so open the page before posting about one.
"None listed" means we have no published date, not that nothing is happening.
`;

for (let w = 0; w < weeks; w++) {
  const monday = addDays(week, w * 7);
  const season = seasonOf(new Date(`${monday}T12:00:00`));
  const plan = SEASONS[season];
  const month = Number(monday.slice(5, 7));
  const hooks = LOCAL_HOOKS.filter((h) => h.months.includes(month)).map((h) => `- ${h.hook}`);
  const slots = WEEKLY_RHYTHM.map((s) => `| ${nice(addDays(monday, DAY_INDEX[s.day]))} | ${KINDS[s.kind] ?? s.kind} | ${s.article ? "Website article and social posts" : "Social posts"} | ${needs(s)} |`);
  md += `
## Week of ${nice(monday)}

**Season:** ${season}. **Lead with:** ${plan.lead.map((l) => LINE_NAMES[l]).join(", ")}. **Also:** ${plan.also.map((l) => LINE_NAMES[l]).join(", ")}.

| Day | Post | Where | Needed from the shop |
| --- | --- | --- | --- |
${slots.join("\n")}

**Season ideas**
${plan.angles.map((a) => `- ${a}`).join("\n")}

**Local hooks**
${hooks.join("\n") || "- None for this month."}

**Events this week**
${eventList(monday, addDays(monday, 6))}
`;
}

md += `\n## All events in these weeks\n\n${eventList(week, last)}\n`;

const out = opt("out");
if (out) {
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, md);
  console.log(`Wrote ${out}`);
} else {
  process.stdout.write(md);
}
