// SL-49: posting state lives in its own document, so a Studio edit can never cause a repost, and a posted
// article can be taken off the site with status "hidden".
// Run: node --experimental-strip-types scripts/check-sl-49-post-state.ts
//
// It runs the REAL n8n Code nodes from automation/n8n/social-approval-queue.json against an in-memory
// dataset, then publishes a Studio edit over the post and checks the automation's view did not move.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { isVisible, POSTED_GROQ, postStateId, POST_STATUSES } from "../src/lib/journal-state.ts";
import { toPostDoc, type Draft } from "./content/lib.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");

// ---------- isVisible: hidden wins, the rest is unchanged ----------
const now = Date.parse("2026-12-13T12:00:00Z");
const past = "2026-12-01T00:00:00Z";
const future = "2027-01-01T00:00:00Z";
assert.equal(isVisible({ status: "hidden", posted: true }, now), false, "a posted article with status hidden is not visible");
assert.equal(isVisible({ status: "hidden", posted: true, publishAt: past }, now), false);
assert.equal(isVisible({ status: "hidden" }, now), false);
assert.equal(isVisible({ status: "draft", posted: true }, now), true, "a posted article sent back to Draft stays up (no 404 from Facebook)");
assert.equal(isVisible({ status: "draft" }, now), false);
for (const status of ["approved", "published"] as const) assert.equal(isVisible({ status, publishAt: past }, now), true, status);
assert.equal(isVisible({ status: "scheduled", publishAt: future }, now), false, "future posts stay off the site");
assert.equal(isVisible({ status: "approved" }, now), true);
assert.ok(POST_STATUSES.includes("hidden"), "hidden is a real status");
assert.match(read("studio/post-schema.ts"), /value: "hidden"/, "the Studio offers Hidden");

// ---------- the post document carries no posting state ----------
const schema = read("studio/post-schema.ts");
const postDef = schema.slice(schema.indexOf("export const postType"));
for (const forbidden of ["facebookUrl", "instagramUrl", "gbpUrl", "postedAt", "lastError", "claimedAt", `name: "results"`]) {
  assert.ok(!postDef.includes(forbidden), `post schema must not hold posting state (${forbidden})`);
}
const stateDef = schema.slice(schema.indexOf("export const postStateType"), schema.indexOf("export const postType"));
for (const need of ["facebookUrl", "instagramUrl", "gbpUrl", "postedAt", "lastError", "claimedAt", "claimedBy", "failedRev"]) assert.ok(stateDef.includes(need), `postState holds ${need}`);
assert.match(stateDef, /readOnly: true/, "postState is read-only in the Studio");
assert.match(read("studio/sanity.config.ts"), /schemaType !== "postState"/, "the Studio cannot create a postState");
assert.match(read("src/lib/journal.ts"), /\$\{POSTED_GROQ\}/, "the site reads posted from postState");
assert.ok(!/results\./.test(read("src/lib/journal.ts")), "the site no longer reads results from the post");
assert.match(POSTED_GROQ, /postState-/);
assert.equal(postStateId("post-x"), "postState-post-x");
assert.equal(postStateId("drafts.post-x"), "postState-post-x", "a Studio draft id maps to the same state document");

// ---------- the n8n workflow: run its real Code nodes ----------
type Json = Record<string, unknown>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Mutation = Record<string, any>;
const wf = JSON.parse(read("automation/n8n/social-approval-queue.json")) as { nodes: { name: string; parameters: Json }[]; connections: Record<string, { main: { node: string }[][] }> };
const node = (name: string) => {
  const n = wf.nodes.find((x) => x.name === name);
  assert.ok(n, `node ${name}`);
  return n.parameters;
};
function run(name: string, $json: Json, byName: Record<string, Json> = {}): Json {
  const $ = (n: string) => ({ first: () => ({ json: byName[n] }), item: { json: byName[n] } });
  const code = node(name).jsCode as string;
  const out = vm.runInNewContext(`(function($json, $){${code}\n})`, {})($json, $) as { json: Json };
  return out.json;
}

// Evaluate the exact expression from the exported node. No email is sent.
const message = String(node("Email the approvers").message);
assert.ok(message.startsWith("={{") && message.endsWith("}}"));
const alertText = vm.runInNewContext(message.slice(3, -2), {
  $: (name: string) => {
    assert.equal(name, "Build the Sanity update");
    return { item: { json: { errors: ["Delivery failed"], problems: ["Check the image"] } } };
  },
}, { timeout: 1000 });
assert.match(alertText, /^Delivery failed\nCheck the image\n/);
assert.match(alertText, /Where posts went/);

const POST_ID = "post-first-fire";
const duePost = {
  _id: POST_ID, _rev: "rev-1", title: "First fire", slug: "first-fire", heroImage: "seasonally-living/brand/x", channels: ["facebook", "instagram", "gbp"],
  social: { facebook: "Fire season is here.", instagram: { caption: "Fire season.", hashtags: ["#wenatchee"] }, gbp: { text: "Fire season is here.", cta: "LEARN_MORE" } },
  results: {}, hasArticle: true,
};
const config = { siteUrl: "https://seasonallyliving.com" };
const guarded = run("Guard and build payloads", duePost, { Config: config });
assert.equal((guarded.problems as string[]).length, 0);
assert.equal(guarded.rev, "rev-1", "the guard carries the post revision");

const fb = run("Facebook result", { id: "1_2" }, { "Post to Facebook?": guarded });
const ig = run("Instagram result", { permalink: "https://www.instagram.com/p/abc/" }, {
  "Post to Instagram?": fb, "Instagram: create media": { id: "c1" }, "Instagram: publish media": { id: "m1" },
});
const gb = run("Google result", { name: "locations/1/localPosts/2", searchUrl: "https://g.co/p/2" }, { "Post to Google?": ig });
const built = run("Build the Sanity update", gb);

const mutations: Mutation[] = [
  ...(fb.persist as Mutation[]), ...(ig.persist as Mutation[]), ...(gb.persist as Mutation[]), ...(built.patch as Mutation[]),
];
const SID = postStateId(POST_ID);
const target = (m: Mutation) => (m.createIfNotExists ?? m.createOrReplace ?? m.create ?? m.patch).id ?? (m.createIfNotExists ?? m.createOrReplace ?? m.create)?._id;
for (const m of mutations) assert.equal(target(m), SID, `every n8n write targets ${SID}, never the post: ${JSON.stringify(m)}`);
assert.ok(!mutations.some((m) => m.patch && ("status" in (m.patch.set ?? {}) || Object.keys(m.patch.set ?? {}).some((k) => k.startsWith("results")))), "n8n never writes status or results onto the post");

// In-memory dataset.
const ds = new Map<string, Json>();
ds.set(POST_ID, { _id: POST_ID, _type: "post", _rev: "rev-1", title: "First fire", status: "approved", slug: { current: "first-fire" } });
function apply(m: Mutation) {
  if (m.createIfNotExists) { if (!ds.has(m.createIfNotExists._id)) ds.set(m.createIfNotExists._id, { ...m.createIfNotExists }); return; }
  if (m.createOrReplace) { ds.set(m.createOrReplace._id, { ...m.createOrReplace }); return; }
  const { id, set = {}, unset = [] } = m.patch;
  const doc = ds.get(id);
  assert.ok(doc, `patch target exists: ${id}`);
  Object.assign(doc, set);
  for (const k of unset) delete doc[k];
}
const stateOf = (postId: string) => ds.get(postStateId(postId));
const posted = (postId: string) => ["facebookUrl", "instagramUrl", "gbpUrl"].some((k) => !!stateOf(postId)?.[k]); // what POSTED_GROQ computes

// The claim node writes the claim before posting.
const claim = JSON.parse(JSON.stringify(node("Sanity: claim post")));
assert.match(String(claim.jsonBody), /state: 'claimed'.*claimedAt.*claimedBy/s, "the claim marker is written first");
assert.match(String(claim.jsonBody), /postState-/, "the claim lands on the postState document");
const claimOutputs = wf.connections["Problems found?"].main[1].map((c) => c.node);
assert.deepEqual(claimOutputs, ["Sanity: claim post"], "claim sits between the guard and the first channel");
assert.equal(wf.connections["Sanity: claim post"].main[0][0].node, "Restore after claim");
assert.equal(wf.connections["Restore after claim"].main[0][0].node, "Post to Facebook?");
apply({ createIfNotExists: { _id: SID, _type: "postState", postId: POST_ID } });
apply({ patch: { id: SID, set: { state: "claimed", claimedAt: "2026-12-13T12:00:00Z", claimedBy: "9" } } });
for (const m of mutations) apply(m);

const before = JSON.stringify(stateOf(POST_ID));
assert.equal(stateOf(POST_ID)?.state, "posted");
assert.equal(stateOf(POST_ID)?.facebookUrl, "https://www.facebook.com/1_2");
assert.equal(stateOf(POST_ID)?.claimedAt, undefined, "the claim is cleared when the run ends");
assert.equal(posted(POST_ID), true);
assert.equal(ds.get(POST_ID)?.status, "approved", "the post's own status was not touched by the automation");

// A Studio edit is published over the post: the editor's document is replaced wholesale, with no state in it.
ds.set(POST_ID, { _id: POST_ID, _type: "post", _rev: "rev-2", title: "First fire (edited)", status: "approved", slug: { current: "first-fire" }, social: { facebook: "Edited." } });
assert.equal(JSON.stringify(stateOf(POST_ID)), before, "publishing a Studio edit does not change what the automation thinks was posted");
assert.equal(posted(POST_ID), true, "still posted after the edit");

// The due query: a posted post is skipped for good, even after the edit; a failed one only when its revision changes.
const dueQuery = String((node("Sanity: approved posts due").queryParameters as { parameters: { name: string; value: string }[] }).parameters.find((p) => p.name === "query")!.value);
assert.match(dueQuery, /_type == "postState" && _id == "postState-" \+ \^\._id && \(state in \["claimed","posted"\] \|\| \(state == "failed" && failedRev == \^\._rev\)\)/, "due query skips claimed, posted and same-revision failures");
assert.match(dueQuery, /"results": coalesce\(\*\[_type == "postState"/, "result links are read from postState");
assert.match(dueQuery, /_rev/, "the revision is fetched");
assert.ok(!/results\./.test(dueQuery.replace(/postState[^}]*\}/g, "")), "the post's own results are not read");

// Failure path: marked failed for this revision, nothing written to the post, links that worked are kept.
const failedRun = run("Build the Sanity update", { ...gb, errors: ["Google: token expired"], results: { facebookUrl: "https://www.facebook.com/1_2" } });
const failedMutations = failedRun.patch as Mutation[];
for (const m of failedMutations) assert.equal(target(m), SID);
const failedSet = failedMutations[1].patch.set;
assert.equal(failedSet.state, "failed");
assert.equal(failedSet.failedRev, "rev-1");
assert.equal(failedSet.facebookUrl, "https://www.facebook.com/1_2");
const problemRun = run("Build the Sanity update", { ...guarded, problems: ["Facebook text is empty"], results: {} });
assert.equal((problemRun.patch as Mutation[])[1].patch.set.state, "failed", "a guard problem is recorded as failed in postState, not by sending the post back to Draft");
assert.ok(!JSON.stringify([failedMutations, problemRun.patch]).includes('"status"'), "no status write anywhere in the failure paths");
assert.match(String(node("Email the approvers").message), /Publish on the post again/);

// Every Sanity write node in the workflow only ever sends mutations built by the nodes above.
for (const n of wf.nodes) {
  const body = String((n.parameters as Json).jsonBody ?? "");
  if (!body) continue;
  assert.ok(!/results\.|status:/.test(body), `${n.name} must not write results or status`);
}

// ---------- the approve route and the draft generator ----------
const route = read("src/app/api/content/approve/route.ts");
const mutateBodies = route.match(/mutations: \[[^\]]*\]/g) ?? [];
assert.equal(mutateBodies.length, 1, "the approve route has exactly one write");
assert.ok(!/postState/.test(mutateBodies[0]), "the approve route does not write posting state");
assert.match(mutateBodies[0], /patch: \{ id, ifRevisionID/, "it patches the post only, guarded by the revision");
assert.match(route, /row\.status === "hidden"[^\n]*409/, "approving cannot un-hide a hidden post");
assert.ok(route.indexOf('row.status === "hidden"') < route.indexOf('row.status === "approved"'), "hidden is checked before 'already approved'");

const draft = { title: "Fire season", excerpt: "x", tags: ["hearth"], body_markdown: "Hello", facebook: "f", instagram_caption: "i", instagram_hashtags: ["#a"], gbp_text: "g", gbp_cta: "LEARN_MORE", needs_confirm: [] } as unknown as Draft;
const doc = toPostDoc(draft, { season: "winter", publishAt: "2026-12-20T17:00:00Z", meta: {}, article: true }) as unknown as Json;
for (const k of ["results", "posted", "postState", "claimedAt", "facebookUrl", "instagramUrl", "gbpUrl", "postedAt", "lastError"]) assert.ok(!(k in doc), `a generated draft carries no posting state (${k})`);
assert.equal(doc.status, "draft");
assert.match(read("scripts/content/import-drafts.ts"), /is posting state; it lives in the postState document/, "import refuses a draft carrying posting state");

// ---------- the README no longer lists the repost risk as a known limit ----------
const readme = read("automation/README.md");
const limits = readme.slice(readme.indexOf("## Known limits"));
assert.ok(!/unpublished Studio edit/i.test(limits), "the repost risk is no longer a known limit");
assert.ok(!/overwrites the saved links/i.test(readme), "the README no longer describes the overwrite");
assert.match(readme, /postState-<post id>/, "the README documents the postState document");
assert.match(readme, /Status = Hidden/, "the README documents the hidden status");

console.log("SL-49 post state: ok");
