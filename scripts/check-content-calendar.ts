// SL-141: dated local events are complete and well ordered, and the calendar view never lists an ended one.
// Run: node --experimental-strip-types scripts/check-content-calendar.ts
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { LOCAL_EVENTS, eventProblems, eventsBetween, type LocalEvent } from "../src/content/calendar.ts";

assert.deepEqual(eventProblems(LOCAL_EVENTS), [], "LOCAL_EVENTS has a bad entry");

const good: LocalEvent = { name: "Test fair", place: "Wenatchee", start: "2027-03-05", end: "2027-03-07", url: "https://example.org/fair", checked: "2026-12-28" };
assert.deepEqual(eventProblems([good]), []);
const bad: [string, Partial<LocalEvent>, RegExp][] = [
  ["start without a year", { start: "03-05" }, /start must be a real date with its year/],
  ["end without a year", { end: "03-07" }, /end must be a real date with its year/],
  ["impossible date", { start: "2027-02-30" }, /start must be a real date/],
  ["no source page", { url: "" }, /no https source page/],
  ["no checked date", { checked: "" }, /no checked date/],
  ["ends before it starts", { end: "2027-03-04" }, /ends before it starts/],
  ["no place", { place: " " }, /no place/],
];
for (const [label, change, message] of bad) assert.match(eventProblems([{ ...good, ...change }]).join("; "), message, label);

const newYear: LocalEvent = { ...good, name: "New Year party", start: "2026-12-31", end: "2027-01-02" };
const outside: LocalEvent = { ...good, name: "Far away", start: "2027-06-01", end: "2027-06-02" };
const list = [outside, good, newYear];
const names = (from: string, to: string, today: string) => eventsBetween(from, to, today, list).map((e) => e.name);
assert.deepEqual(names("2027-03-01", "2027-03-07", "2027-01-10"), ["Test fair"], "inside the range; others are outside");
assert.deepEqual(names("2027-04-05", "2027-04-11", "2027-01-10"), [], "nothing in range");
assert.deepEqual(names("2026-12-28", "2027-01-03", "2026-12-28"), ["New Year party"], "crosses New Year");
assert.deepEqual(names("2027-01-01", "2027-01-07", "2027-01-01"), ["New Year party"], "started last year, still on");
assert.deepEqual(names("2026-12-28", "2027-01-03", "2027-01-03"), [], "an ended event is not upcoming");
assert.deepEqual(names("2027-03-01", "2027-03-07", "2027-03-07"), ["Test fair"], "the last day still counts");

// The command itself, against the real list, across New Year.
const run = (...args: string[]) =>
  spawnSync(process.execPath, ["--experimental-strip-types", "--no-warnings", "scripts/content/render-calendar.ts", ...args], { encoding: "utf8" });
const view = run("--week", "2026-12-28", "--weeks", "3", "--today", "2026-12-28");
assert.equal(view.status, 0, view.stderr);
for (const text of ["Week of Mon, Dec 28, 2026", "Week of Mon, Jan 11, 2027", "**Lead with:** stoves and fireplaces", "A new arrival", "Burn-ban days", "Winter Karneval", "Ice Weekend"]) {
  assert.ok(view.stdout.includes(text), `view is missing "${text}"`);
}
assert.ok(!view.stdout.includes("Rails & Ales"), "an event outside the range is not listed");
const later = run("--week", "2026-12-28", "--weeks", "3", "--today", "2027-02-01");
assert.equal(later.status, 0, later.stderr);
assert.ok(!/Winter Karneval|Winterfest/.test(later.stdout), "a past week must not list ended events");
for (const args of [["--week", "2027-01-12"], ["--weeks", "0"], ["--weeks", "two"], ["--wekes", "2"]]) {
  assert.notEqual(run(...args).status, 0, `${args.join(" ")} must be refused`);
}

console.log(`content calendar: ${LOCAL_EVENTS.length} dated events OK`);
