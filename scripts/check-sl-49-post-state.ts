// SL-49: posting state lives in its own document, so a Studio edit can never cause a repost, and a posted
// article can be taken off the site with status "hidden".
// Run: node --experimental-strip-types scripts/check-sl-49-post-state.ts
//
// It runs the REAL n8n Code nodes and the REAL GROQ queries from automation/n8n/social-approval-queue.json
// against an in-memory Sanity (groq-js), races two overlapping runs for one claim, then publishes a Studio
// edit over the post and checks the automation's due query still excludes it.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { evaluate, parse } from "groq-js";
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

// ---------- the n8n workflow: run its real Code nodes and its real GROQ against an in-memory dataset ----------
type Json = Record<string, unknown>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Mutation = Record<string, any>;
type Doc = Json & { _id: string; _type: string; _rev: string };
const wf = JSON.parse(read("automation/n8n/social-approval-queue.json")) as { nodes: { name: string; parameters: Json }[]; connections: Record<string, { main: { node: string }[][] }> };
const node = (name: string) => {
  const n = wf.nodes.find((x) => x.name === name);
  assert.ok(n, `node ${name}`);
  return n.parameters;
};
function run(name: string, $json: Json, byName: Record<string, Json> = {}, executionId = "100"): Json {
  const $ = (n: string) => ({ first: () => ({ json: byName[n] }), item: { json: byName[n] } });
  const code = node(name).jsCode as string;
  const out = vm.runInNewContext(`(function($json, $, $execution){${code}\n})`, {})($json, $, { id: executionId }) as { json: Json };
  return out.json;
}
// Evaluate the exact expression exported on a node (the part between "={{" and "}}"), e.g. an If condition.
function expr(source: string, $json: Json): unknown {
  assert.ok(source.startsWith("={{") && source.endsWith("}}"), `n8n expression: ${source}`);
  return vm.runInNewContext(source.slice(3, -2), { $json }, { timeout: 1000 });
}
const conditionOf = (name: string) => ((node(name).conditions as { conditions: { leftValue: string }[] }).conditions[0].leftValue);
const queryParam = (name: string, p: string) => String((node(name).queryParameters as { parameters: { name: string; value: string }[] }).parameters.find((x) => x.name === p)!.value);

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

// A minimal Sanity: ids are unique, every write bumps _rev, and a transaction is all-or-nothing. Same
// rules as the real mutate API for the operations the workflow uses (create is exclusive, ifRevisionID is checked).
class Dataset {
  docs = new Map<string, Doc>();
  private n = 0;
  put(doc: Json & { _id: string; _type: string }) { this.docs.set(doc._id, { ...doc, _rev: String(doc._rev ?? `r${++this.n}`) } as Doc); }
  /** Bring in a Studio publish: the editor's document replaces the post wholesale, with a new revision. */
  studioPublish(doc: Json & { _id: string; _type: string }) { this.docs.set(doc._id, { ...doc, _rev: `r${++this.n}` } as Doc); }
  mutate(mutations: Mutation[]): { statusCode: number; message?: string } {
    const next = new Map([...this.docs].map(([k, v]) => [k, { ...v }]));
    for (const m of mutations) {
      if (m.create) {
        if (next.has(m.create._id)) return { statusCode: 409, message: `Document by ID "${m.create._id}" already exists` };
        next.set(m.create._id, { ...m.create, _rev: `r${++this.n}` });
      } else if (m.createIfNotExists) {
        if (!next.has(m.createIfNotExists._id)) next.set(m.createIfNotExists._id, { ...m.createIfNotExists, _rev: `r${++this.n}` });
      } else if (m.createOrReplace) {
        next.set(m.createOrReplace._id, { ...m.createOrReplace, _rev: `r${++this.n}` });
      } else if (m.patch) {
        const { id, ifRevisionID, set = {}, unset = [] } = m.patch;
        const doc = next.get(id);
        if (!doc) return { statusCode: 404, message: `Document not found: ${id}` };
        if (ifRevisionID !== undefined && doc._rev !== ifRevisionID) return { statusCode: 409, message: `Revision mismatch on ${id}` };
        Object.assign(doc, set, { _rev: `r${++this.n}` });
        for (const k of unset) delete (doc as Json)[k];
      } else return { statusCode: 400, message: `unsupported mutation ${JSON.stringify(m)}` };
    }
    this.docs = next;
    return { statusCode: 200 };
  }
  /** Run a real GROQ query (the exact text from the workflow) against the dataset. */
  async query(q: string, params: Json = {}, at = Date.parse("2026-12-14T12:00:00Z")): Promise<unknown> {
    const tree = parse(q, { params });
    return (await evaluate(tree, { dataset: [...this.docs.values()], params, timestamp: new Date(at) })).get();
  }
}

const POST_ID = "post-first-fire";
const SID = postStateId(POST_ID);
const studioPost = (rev: string, title = "First fire", extra: Json = {}) => ({
  _id: POST_ID, _type: "post", _rev: rev, title, status: "approved", slug: { current: "first-fire" }, heroImage: "seasonally-living/brand/x",
  channels: ["facebook", "instagram", "gbp"], body: [{ _type: "block" }],
  social: { facebook: "Fire season is here.", instagram: { caption: "Fire season.", hashtags: ["#wenatchee"] }, gbp: { text: "Fire season is here.", cta: "LEARN_MORE" } },
  ...extra,
});
const freshDataset = (withStateDoc?: Json) => {
  const ds = new Dataset();
  ds.put(studioPost("rev-1"));
  if (withStateDoc) ds.put({ _id: SID, _type: "postState", postId: POST_ID, ...withStateDoc });
  return ds;
};

// The due query, exactly as exported, run through a real GROQ engine.
const dueQuery = queryParam("Sanity: approved posts due", "query");
assert.equal(queryParam("Sanity: approved posts due", "perspective"), "published");
const due = async (ds: Dataset) => (await ds.query(dueQuery)) as { _id: string; _rev: string; results: Record<string, string> }[];

// ---------- the claim is exclusive: only one of two overlapping runs may post ----------
const guardInput = async (ds: Dataset) => {
  const [post] = await due(ds);
  assert.ok(post, "the post is due");
  return run("Guard and build payloads", post as unknown as Json, { Config: { siteUrl: "https://seasonallyliving.com" } });
};
const stateQuery = queryParam("Sanity: read post state", "query");
// The three steps of one run's claim, split so a test can interleave two runs between them.
const readState = async (ds: Dataset) => ({ result: await ds.query(stateQuery, { sid: JSON.parse(String(expr(queryParam("Sanity: read post state", "$sid"), { id: POST_ID }))) }) });
const planClaim = (guarded: Json, read: Json, executionId: string) => run("Plan the claim", read, { "Guard and build payloads": guarded }, executionId);
const submitClaim = (ds: Dataset, plan: Json) => {
  const toClaim = expr(conditionOf("Anything to claim?"), plan);
  if (!toClaim) return { sent: false, statusCode: 0 };
  // Mirrors "Sanity: claim post": the body is the planned mutations and a 4xx does not throw (neverError + fullResponse).
  assert.match(String(node("Sanity: claim post").jsonBody), /mutations: \$json\.claimMutations/);
  const response = (node("Sanity: claim post").options as { response: { response: { fullResponse: boolean; neverError: boolean } } }).response.response;
  assert.deepEqual(response, { fullResponse: true, neverError: true }, "a rejected claim comes back as a status code, not as an error that retries");
  const { statusCode } = ds.mutate(plan.claimMutations as Mutation[]);
  return { sent: true, statusCode };
};
const wonClaim = (r: { sent: boolean; statusCode: number }) => r.sent && expr(conditionOf("Won the claim?"), { statusCode: r.statusCode }) === true;

for (const scenario of ["no state document yet", "links saved, no claim yet"] as const) {
  for (const winner of ["A", "B"] as const) {
    const ds = scenario === "no state document yet" ? freshDataset() : freshDataset({ facebookUrl: "https://www.facebook.com/old" });
    const g = await guardInput(ds);
    // Both runs read the post as eligible, both plan a claim; neither has written yet.
    const readA = await readState(ds), readB = await readState(ds);
    const planA = planClaim(g, readA, "A"), planB = planClaim(g, readB, "B");
    assert.equal((planA.claimMutations as Mutation[]).length, 1, `${scenario}: run A plans a claim`);
    assert.equal((planB.claimMutations as Mutation[]).length, 1, `${scenario}: run B plans a claim`);
    const order = winner === "A" ? [["A", planA], ["B", planB]] as const : [["B", planB], ["A", planA]] as const;
    const results = order.map(([who, plan]) => ({ who, ...submitClaim(ds, plan) }));
    const winners = results.filter(wonClaim);
    assert.equal(winners.length, 1, `${scenario}: exactly one overlapping run wins the claim (${JSON.stringify(results)})`);
    assert.equal(winners[0].who, winner, `${scenario}: the first write wins`);
    assert.equal(results.find((r) => !wonClaim(r))!.statusCode, 409, `${scenario}: the loser is rejected by Sanity`);
    assert.equal(ds.docs.get(SID)?.state, "claimed");
    assert.equal(ds.docs.get(SID)?.claimedBy, winner, "the claim is the winner's");
    if (scenario === "links saved, no claim yet") assert.equal(ds.docs.get(SID)?.facebookUrl, "https://www.facebook.com/old", "claiming keeps the saved links");
    assert.equal((await due(ds)).length, 0, `${scenario}: a claimed post is not due`);
  }
}

// A run that read the state before another run finished still cannot overwrite a completed post.
{
  const ds = freshDataset();
  const g = await guardInput(ds);
  const late = planClaim(g, await readState(ds), "B");
  const early = planClaim(g, await readState(ds), "A");
  assert.ok(wonClaim(submitClaim(ds, early)));
  ds.mutate([{ patch: { id: SID, set: { state: "posted", facebookUrl: "https://www.facebook.com/1_2" }, unset: ["claimedAt", "claimedBy"] } }]);
  const lateResult = submitClaim(ds, late);
  assert.equal(wonClaim(lateResult), false, "a stale claim cannot take a post that has since been posted");
  assert.equal(ds.docs.get(SID)?.state, "posted", "the posted state is intact");
  // And a run that reads after the fact does not even try.
  const afterPlan = planClaim(g, await readState(ds), "C");
  assert.equal((afterPlan.claimMutations as Mutation[]).length, 0);
  assert.match(String(afterPlan.skipped), /already posted/);
  assert.equal(expr(conditionOf("Anything to claim?"), afterPlan), false);
  const claimedPlan = planClaim(g, { result: { _rev: "x", state: "claimed" } }, "D");
  assert.equal((claimedPlan.claimMutations as Mutation[]).length, 0, "an already-claimed post is not claimed again");
  const sameRevFail = planClaim(g, { result: { _rev: "x", state: "failed", failedRev: g.rev } }, "E");
  assert.equal((sameRevFail.claimMutations as Mutation[]).length, 0, "a failure at this revision is not claimed");
  const oldRevFail = planClaim(g, { result: { _rev: "x", state: "failed", failedRev: "older" } }, "F");
  assert.equal((oldRevFail.claimMutations as Mutation[]).length, 1, "a failure at an older revision can be claimed again");
}

// Graph: nothing that sends or finishes a post can be reached without passing the claim.
{
  const publish = ["Facebook Page: publish", "Instagram: create media", "Google Business Profile: publish post", "Build the Sanity update"];
  const next = (n: string) => (wf.connections[n]?.main ?? []).flat().map((c) => c.node);
  const seen = new Set<string>(["Sanity: claim post"]);
  const queue = ["Every 15 minutes (8am-8pm)"];
  while (queue.length) {
    const cur = queue.shift()!;
    if (seen.has(cur)) continue;
    seen.add(cur);
    queue.push(...next(cur));
  }
  for (const p of publish) assert.ok(!seen.has(p), `${p} is only reachable through "Sanity: claim post"`);
  assert.deepEqual(wf.connections["Sanity: claim post"].main[0].map((c) => c.node), ["Won the claim?"]);
  assert.equal(wf.connections["Won the claim?"].main[0][0].node, "Restore after claim", "only a won claim continues");
  assert.equal(wf.connections["Won the claim?"].main[1][0].node, "Stop: another run claimed it first");
  assert.ok(!(wf.connections["Stop: another run claimed it first"]?.main ?? []).flat().length, "a lost claim ends the run");
  assert.ok(!(wf.connections["Stop: already claimed or posted"]?.main ?? []).flat().length, "a skipped post ends the run");
  assert.equal(wf.connections["Problems found?"].main[0][0].node, "Build the Sanity update");
  assert.equal(wf.connections["Problems found?"].main[1][0].node, "Post to Facebook?");
}

// ---------- a full successful run, then a Studio edit published over the post ----------
const ds = freshDataset();
const guarded = await guardInput(ds);
assert.equal((guarded.problems as string[]).length, 0);
assert.equal(guarded.rev, "rev-1", "the guard carries the post revision");
const winner = planClaim(guarded, await readState(ds), "9");
assert.ok(wonClaim(submitClaim(ds, winner)), "the only run wins its claim");

const fb = run("Facebook result", { id: "1_2" }, { "Post to Facebook?": guarded });
const ig = run("Instagram result", { permalink: "https://www.instagram.com/p/abc/" }, {
  "Post to Instagram?": fb, "Instagram: create media": { id: "c1" }, "Instagram: publish media": { id: "m1" },
});
const gb = run("Google result", { name: "locations/1/localPosts/2", searchUrl: "https://g.co/p/2" }, { "Post to Google?": ig });
const built = run("Build the Sanity update", gb);

const mutations: Mutation[] = [
  ...(fb.persist as Mutation[]), ...(ig.persist as Mutation[]), ...(gb.persist as Mutation[]), ...(built.patch as Mutation[]),
];
const target = (m: Mutation) => (m.createIfNotExists ?? m.createOrReplace ?? m.create ?? m.patch).id ?? (m.createIfNotExists ?? m.createOrReplace ?? m.create)?._id;
for (const m of mutations) assert.equal(target(m), SID, `every n8n write targets ${SID}, never the post: ${JSON.stringify(m)}`);
assert.ok(!mutations.some((m) => m.patch && ("status" in (m.patch.set ?? {}) || Object.keys(m.patch.set ?? {}).some((k) => k.startsWith("results")))), "n8n never writes status or results onto the post");
for (const m of mutations) assert.equal(ds.mutate([m]).statusCode, 200);

const stateOf = () => ds.docs.get(SID);
const before = JSON.stringify(stateOf());
assert.equal(stateOf()?.state, "posted");
assert.equal(stateOf()?.facebookUrl, "https://www.facebook.com/1_2");
assert.equal(stateOf()?.claimedAt, undefined, "the claim is cleared when the run ends");
assert.equal(ds.docs.get(POST_ID)?.status, "approved", "the post's own status was not touched by the automation");
assert.equal((await due(ds)).length, 0, "a posted article is not due");

// A Studio edit is published over the post: the editor's document is replaced wholesale, with no state in it.
ds.studioPublish(studioPost("ignored", "First fire (edited)", { social: { facebook: "Edited." } }));
assert.notEqual(ds.docs.get(POST_ID)?._rev, "rev-1", "the edit is a new revision");
assert.equal(JSON.stringify(stateOf()), before, "publishing a Studio edit does not change what the automation thinks was posted");
assert.equal((await due(ds)).length, 0, "the edited post is NOT due again: the real due query still excludes it, so it cannot be reposted");
// The same, read through the site's query: still reported as posted.
assert.equal(await ds.query(`*[_type == "post"][0]{"posted": ${POSTED_GROQ}}.posted`), true, "still posted after the edit");

// The check has teeth: flip the due query's final test and the edited, posted article IS selected.
const broken = dueQuery.replace(/\)\]\) == 0/, ")]) > 0");
assert.notEqual(broken, dueQuery, "the mutation applied");
const wrongDueQuery = (await ds.query(broken)) as unknown[];
assert.equal(wrongDueQuery.length, 1, "a broken eligibility rule would select the posted article, so the assertion above can fail");

// A failed post is retried only after the post is edited and published again (a new revision).
{
  const f = freshDataset();
  assert.equal(f.mutate([{ create: { _id: SID, _type: "postState", postId: POST_ID, state: "failed", failedRev: "rev-1", facebookUrl: "https://www.facebook.com/1_2" } }]).statusCode, 200);
  assert.equal((await due(f)).length, 0, "failed at this revision: not retried");
  f.studioPublish(studioPost("ignored", "First fire (fixed)"));
  const again = await due(f);
  assert.equal(again.length, 1, "after the edit it is due again");
  assert.equal(again[0].results.facebookUrl, "https://www.facebook.com/1_2", "the links that worked ride along, so those channels are skipped");
  const retryGuard = run("Guard and build payloads", again[0] as unknown as Json, { Config: { siteUrl: "https://seasonallyliving.com" } });
  assert.equal(retryGuard.wantFacebook, false, "Facebook is not posted twice");
  assert.equal(retryGuard.wantInstagram, true);
}

// ---------- failure paths ----------
// Marked failed for this revision, nothing written to the post, links that worked are kept.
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
