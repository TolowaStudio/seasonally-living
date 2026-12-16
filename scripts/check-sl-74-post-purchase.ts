// SL-74: post-delivery follow-ups (spa registration, 1-10 score, Google review link). Test data only; sends nothing.
import assert from "node:assert/strict";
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
assert.ok(!/How was us/.test(feedbackScoreEmail({ ...base, staffName: undefined }).text));
assert.match(feedbackScoreEmail({ ...base, staffName: undefined }).text, /^How did we do\? On a scale of 1 to 10/m);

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

// Review-gating, submit handling, API delivery and the on-site CTA are exercised for real in
// scripts/check-sl-74-post-purchase-runtime.ts (route, rendered form, footer, Sanity populated and empty).
console.log("SL-74 post-purchase checks passed");
