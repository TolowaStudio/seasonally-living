// SL-117: Pillar 4 wellness articles. Run: node --experimental-strip-types scripts/check-sl-117-wellness-articles.ts
// Fails if: disease-treatment language appears (with positive and negative fixtures), a wellness claim outside an evidence row
// is ungraded, a grade contradicts its definition, an article lacks FAQ / Solara+Aura mentions / its required topic, or
// the RENDERED routes leak a draft in production, drop Article/FAQPage JSON-LD, or list a draft in the sitemap.
import assert from "node:assert/strict";
import type React from "react";
import { readFileSync } from "node:fs";
import { register } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { sentences, treatmentProblems, ungradedProblems } from "./wellness-claims.ts";

register("./test-support/ts-loader.mjs", import.meta.url);
const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const { EVIDENCE_KEY, WELLNESS_ARTICLES, WELLNESS_DISCLAIMER } = await import("../src/content/wellness-articles.ts");
const { isArticleIndexable, isArticleVisible } = await import("../src/lib/wellness-gate.ts");
type Article = (typeof WELLNESS_ARTICLES)[number];

// ---- 1. Claim-rule fixtures: the checker itself must reject affirmative claims and accept denials. ----
for (const bad of [
  "This sauna treats hypertension and requires no medication.",
  "Our panels treat sore joints and we do not hide it.",
  "It prevents illness, but we won't say more.",
  "Red light cures acne.",
  "Regular use reduces the risk of disease.",
  "Studies link sauna use to lower mortality.",
  "We don't treat colds, but this sauna treats asthma.",
]) assert.ok(treatmentProblems(bad).length > 0, `treatment checker must flag: ${bad}`);
for (const good of [
  "We won't tell you either product treats, cures or prevents a disease or condition.",
  "It can't tell you that a sauna will treat, cure or prevent anything, and we don't claim it will.",
  "It does not say any sauna or light device treats, cures or prevents any condition.",
  "Hydrate before and after.",
]) assert.deepEqual(treatmentProblems(good), [], `treatment checker must allow: ${good}`);
for (const bad of ["Our commercial-grade sauna improves sleep.", "This graded sauna helps you relax.", "Saunas help you sleep better.", "A session can lift your mood.", "Infrared cabins improve circulation.", "Most people sweat within minutes."])
  assert.ok(ungradedProblems(bad).length > 0, `grading checker must flag: ${bad}`);
for (const good of ["Heart rate rises in a session (Evidence: Stronger).", "We don't say a sauna will improve sleep.", "Hydrate before and after."])
  assert.deepEqual(ungradedProblems(good), [], `grading checker must allow: ${good}`);

// ---- 2. Copy: every sentence, all fields. Prose outside evidence rows may not make an ungraded wellness claim. ----
const evidenceText = (a: Article) => a.sections.flatMap((s) => (s.evidence ?? []).flatMap((e) => [e.claim, e.note]));
const proseText = (a: Article) => [
  a.title, a.description, a.lead, a.cta.title, a.cta.body,
  ...a.sections.flatMap((s) => [s.heading, ...s.paragraphs]),
  ...a.faqs.flatMap((f) => [f.q, f.a]),
];
for (const a of WELLNESS_ARTICLES) {
  for (const t of [...proseText(a), ...evidenceText(a), WELLNESS_DISCLAIMER])
    for (const s of sentences(t)) assert.deepEqual(treatmentProblems(s), [], `${a.slug}: ${treatmentProblems(s)[0]}`);
  for (const t of [...proseText(a), WELLNESS_DISCLAIMER])
    for (const s of sentences(t)) assert.deepEqual(ungradedProblems(s), [], `${a.slug}: ${ungradedProblems(s)[0]}`);
}

// ---- 3. Required topics: exactly one of each, and the explainer answers why sellers bundle. ----
assert.deepEqual(WELLNESS_ARTICLES.map((a) => a.slug).sort(), ["infrared-vs-red-light", "research"]);
const explainer = WELLNESS_ARTICLES.find((a) => a.slug === "infrared-vs-red-light")!;
const research = WELLNESS_ARTICLES.find((a) => a.slug === "research")!;
assert.match(explainer.title, /Infrared Sauna vs\.? Red Light/i);
assert.match(research.title, /Research Actually Says About Sauna Bathing/i);
const bundle = explainer.sections.find((s) => /why sellers bundle/i.test(s.heading));
assert.ok(bundle && bundle.paragraphs.join(" ").length > 300, "explainer needs a real 'Why sellers bundle them' section");
assert.ok(explainer.faqs.some((f) => /bundle/i.test(f.q)), "explainer FAQ must answer why sellers bundle");

// ---- 4. Evidence grades: defined, matched to the study design the text describes. ----
for (const a of WELLNESS_ARTICLES) {
  const all = [...proseText(a)].join(" ");
  assert.match(all, /Solara/, `${a.slug}: mentions Cal Spas Solara`);
  assert.match(all, /Cal Aura/, `${a.slug}: mentions Cal Aura`);
  assert.ok(a.faqs.length >= 4, `${a.slug}: FAQ`);
  const ev = a.sections.flatMap((s) => s.evidence ?? []);
  assert.ok(ev.length >= 3 && ev.every((e) => e.grade in EVIDENCE_KEY && e.note.length > 10), `${a.slug}: every evidence row graded`);
  for (const e of ev) {
    const t = `${e.claim} ${e.note}`;
    // Self-report, surveys and observational designs cannot be graded Stronger; Stronger needs a measured outcome with no such caveat.
    if (/\b(self-report\w*|survey\w*|observational|association)\b/i.test(t)) assert.ok(e.grade !== "Stronger", `${a.slug}: "${e.claim}" is ${e.grade} but rests on weak design`);
    // Self-report and surveys are Limited at best; observational population work is Moderate at best.
    if (/\b(self-report\w*|surveys?)\b/i.test(t)) assert.ok(e.grade === "Limited" || e.grade === "Early", `${a.slug}: "${e.claim}" rests on self-report so it must be Limited or Early, not ${e.grade}`);
  }
  assert.doesNotMatch(EVIDENCE_KEY.Moderate, /controlled/i, "Moderate definition must not demand controlled studies the rows don't have");
  assert.equal(a.ownerApproved, false, `${a.slug}: ships as draft until the owner approves (flip only in a reviewed PR with owner sign-off)`);
}

// ---- 5. Gate helper. ----
for (const a of WELLNESS_ARTICLES) {
  assert.equal(isArticleVisible(a, { NODE_ENV: "production" }), false);
  assert.equal(isArticleVisible(a, { NODE_ENV: "production", WELLNESS_PREVIEW: "1" }), true);
  assert.equal(isArticleIndexable(a), false);
}
assert.equal(isArticleVisible({ ownerApproved: true }, { NODE_ENV: "production" }), true);

// ---- 6. Rendered routes: production draft, review preview, approved page; parsed Article + FAQPage JSON-LD. ----
const { renderToReadableStream } = await import("react-dom/server");
const renderToStaticMarkup = async (el: React.ReactElement) => {
  const stream = await renderToReadableStream(el);
  await stream.allReady;
  return new Response(stream).text();
};
const sanity = await import("./test-support/stubs/sanity.ts");
sanity.state.settings = { ...(await import("../src/content/settings.ts")).SETTINGS };
const { default: Page, wellnessMetadata } = await import("../src/components/WellnessArticlePage.tsx");
const routes = { "infrared-vs-red-light": await import("../src/app/saunas/infrared-vs-red-light/page.tsx"), research: await import("../src/app/saunas/research/page.tsx") } as const;

const env = process.env as Record<string, string | undefined>;
const saved = { n: env.NODE_ENV, p: env.WELLNESS_PREVIEW };
async function render(slug: keyof typeof routes) {
  // The route renders <WellnessArticlePage slug=.../>; resolve that async server component the way Next does.
  const routeEl = (routes[slug].default as () => React.ReactElement<{ slug: string }>)();
  assert.equal(routeEl.type, Page, `${slug}: route renders the shared gated component`);
  assert.equal(routeEl.props.slug, slug);
  return await renderToStaticMarkup((await Page(routeEl.props)) as React.ReactElement);
}
const ld = (html: string) =>
  [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map((m) => JSON.parse(m[1].replace(/&quot;/g, '"')) as Record<string, unknown>);
const is404 = async (slug: keyof typeof routes) => {
  try { await render(slug); return false; } catch (e) { return (e as { digest?: string }).digest === "NEXT_HTTP_ERROR_FALLBACK;404"; }
};

try {
  for (const a of WELLNESS_ARTICLES) {
    const slug = a.slug;
    const was = a.ownerApproved;
    // Production, draft: 404 and no metadata leak.
    env.NODE_ENV = "production"; delete env.WELLNESS_PREVIEW;
    assert.ok(await is404(slug), `${slug}: production draft must 404`);
    assert.deepEqual(wellnessMetadata(slug), {}, `${slug}: production draft emits no metadata`);

    // Review preview: renders with the draft banner, noindex, and parsed Article + FAQPage JSON-LD.
    env.WELLNESS_PREVIEW = "1";
    const html = await render(slug);
    assert.match(html, /DRAFT for owner review/, `${slug}: preview shows the draft notice`);
    assert.deepEqual(wellnessMetadata(slug).robots, { index: false, follow: false }, `${slug}: preview is noindex`);
    const blocks = ld(html);
    const art = blocks.find((b) => b["@type"] === "Article");
    const faq = blocks.find((b) => b["@type"] === "FAQPage") as { mainEntity: { name: string; acceptedAnswer: { text: string } }[] } | undefined;
    assert.ok(art && art.headline === a.title && art.datePublished === a.datePublished, `${slug}: Article JSON-LD emitted`);
    assert.ok(faq && faq.mainEntity.length === a.faqs.length && faq.mainEntity.every((q, i) => q.name === a.faqs[i].q && q.acceptedAnswer.text === a.faqs[i].a), `${slug}: FAQPage JSON-LD emitted and matches the visible FAQ`);
    for (const g of Object.keys(EVIDENCE_KEY)) assert.ok(html.includes(g), `${slug}: grade key shows ${g}`);
    // Each claim must show ITS grade in its own row (the key above lists every grade, so it cannot prove this).
    const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;");
    for (const e of a.sections.flatMap((s) => s.evidence ?? []))
      assert.ok(new RegExp(`Evidence: (?:<!-- -->)?${e.grade}</span><p[^>]*>${esc(e.claim).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}</p>`).test(html), `${slug}: row "${e.claim}" must display Evidence: ${e.grade}`);

    // Approved, production: public, no draft banner, indexable.
    a.ownerApproved = true;
    env.NODE_ENV = "production"; delete env.WELLNESS_PREVIEW;
    const pub = await render(slug);
    assert.doesNotMatch(pub, /DRAFT for owner review/, `${slug}: approved page has no draft notice`);
    assert.ok(ld(pub).some((b) => b["@type"] === "Article") && ld(pub).some((b) => b["@type"] === "FAQPage"), `${slug}: approved page keeps JSON-LD`);
    assert.equal(wellnessMetadata(slug).robots, undefined, `${slug}: approved page is indexable`);
    a.ownerApproved = was;
  }
} finally {
  for (const a of WELLNESS_ARTICLES) a.ownerApproved = false;
  if (saved.n === undefined) delete env.NODE_ENV; else env.NODE_ENV = saved.n;
  if (saved.p === undefined) delete env.WELLNESS_PREVIEW; else env.WELLNESS_PREVIEW = saved.p;
}

// ---- 7. Sitemap lists only approved articles (and route files exist). ----
const sitemap = readFileSync(join(root, "src/app/sitemap.ts"), "utf8");
assert.match(sitemap, /WELLNESS_ARTICLES\.filter\(\(a\) => a\.ownerApproved\)/, "sitemap must list only owner-approved articles");

console.log("ok: wellness articles are evidence-graded, claim-free, gated for owner review");
