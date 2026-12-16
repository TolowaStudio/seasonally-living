// SL-74: post-delivery follow-ups (spa registration, 1-10 score, Google review link). Test data only; sends nothing.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  POST_PURCHASE_SEQUENCE, SCORE_VALUES, feedbackScoreEmail, parseScore, postPurchaseMessage, reviewLinkEmail,
  reviewLinkOf, scoreLink, spaRegistrationEmail, type PostPurchaseInput,
} from "../src/lib/post-purchase.ts";

const base: PostPurchaseInput = { firstName: "Pat Test", staffName: "Kimberly", ref: "ORD-123", siteUrl: "https://www.seasonallyliving.com/", phoneDisplay: "(509) 667-8833" };

// parseScore: integers 1-10 only.
for (const ok of [1, 5, 10, "7", " 10 "]) assert.equal(parseScore(ok), typeof ok === "number" ? ok : Number(ok));
for (const bad of [0, 11, -1, 5.5, "", "abc", "1e1", "07x", null, undefined, NaN, {}, [3]]) assert.equal(parseScore(bad), null, String(bad));
assert.deepEqual(SCORE_VALUES, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);

// Sequence: registration -> score -> review, in day order, review day 7 (matches SL-34).
assert.deepEqual(POST_PURCHASE_SEQUENCE.map((s) => s.id), ["spa-registration", "feedback-score", "review-link"]);
const days = POST_PURCHASE_SEQUENCE.map((s) => s.dayAfterDelivery);
assert.deepEqual([...days].sort((a, b) => a - b), days);
assert.equal(days[2], 7);

// Spa registration reminder.
const reg = spaRegistrationEmail(base);
assert.match(reg.text, /Hi Pat,/);
assert.match(reg.text, /have you had the opportunity to register it|Have you had the opportunity to register it/i);
assert.ok(!reg.text.includes("Register here"), "no registration URL, no link line");
assert.match(spaRegistrationEmail({ ...base, registrationUrl: "https://example.com/reg" }).html, /href="https:\/\/example\.com\/reg"/);

// Score email: ten links, one per value, on the site origin, with the ref.
const sc = feedbackScoreEmail(base);
assert.match(sc.text, /How was Kimberly\?/);
for (const n of SCORE_VALUES) assert.ok(sc.text.includes(`${n}: https://www.seasonallyliving.com/review/score?s=${n}&r=ORD-123`), `score ${n}`);
assert.equal(scoreLink({ siteUrl: base.siteUrl }, 4), "https://www.seasonallyliving.com/review/score?s=4");
assert.match(feedbackScoreEmail({ ...base, staffName: undefined }).text, /How was us\?|How did we do/);

// Review link: Google URL once populated, /review before; identical for every buyer (no score input exists).
assert.equal(reviewLinkOf(base), "https://www.seasonallyliving.com/review");
const g = "https://g.page/r/TEST/review";
assert.equal(reviewLinkOf({ ...base, googleReviewUrl: ` ${g} ` }), g);
assert.ok(reviewLinkEmail({ ...base, googleReviewUrl: g }).text.includes(g));
assert.ok(reviewLinkEmail(base).html.includes("https://www.seasonallyliving.com/review"));
assert.ok(!/score|rating|\d+\s*\/\s*10/i.test(reviewLinkEmail(base).text), "review email never references the score");
assert.equal(postPurchaseMessage("review-link", base).subject, reviewLinkEmail(base).subject);

// No incentives anywhere, and HTML escapes the name.
for (const m of [reg, sc, reviewLinkEmail(base)]) assert.ok(!/discount|free |gift|entry|reward|coupon/i.test(m.text), m.subject);
assert.ok(!spaRegistrationEmail({ ...base, firstName: "<b>x" }).html.includes("<b>x"));

// Gating guard: the score form's success state and the score API must not branch on the score for the review link.
const form = readFileSync(new URL("../src/components/ScoreForm.tsx", import.meta.url), "utf8");
assert.ok(!/score\s*[>=<]+\s*\d/.test(form.split("status === \"sent\"")[1] ?? ""), "review link must not depend on the score value");
assert.match(form, /Leave a Google review/);

// Footer CTA exists.
assert.match(readFileSync(new URL("../src/components/Footer.tsx", import.meta.url), "utf8"), /href="\/review"/);
console.log("SL-74 post-purchase checks passed");
