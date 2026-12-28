// Acceptance checks for generate-heroes.mjs `edit` (SL-135): same hero scene, new product from reference photos.
// Run: node --experimental-strip-types scripts/check-sl-135-hero-edit.ts
// Runs the real script with the network stubbed (test-support/stub-hero-apis.mjs).
//  1. --refs, their file type, --frames, --only, --variants and --model are validated before any request.
//  2. Desktop edits the live desktop hero at 16:9, phone edits the live phone hero at 9:16.
//  3. Each request sends the base frame first, then the references in order, then a prompt that swaps the tub and
//     keeps the scene.
//  4. The stable Gemini image model is preferred, and an edit never uses Imagen.
//  5. A run whose images fail after every retry exits nonzero.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

type Part = { text?: string; inlineData?: { mimeType: string; data: string } };
type Entry = {
  kind: "base" | "models" | "generate";
  url?: string;
  model?: string;
  body?: { contents: { parts: Part[] }[]; generationConfig: { imageConfig: { aspectRatio: string } } };
};

const here = dirname(fileURLToPath(import.meta.url));
const stub = pathToFileURL(join(here, "test-support/stub-hero-apis.mjs")).href;
const tmp = mkdtempSync(join(tmpdir(), "sl-135-"));
const b64 = (s: string) => Buffer.from(s).toString("base64");
const ephemeralKey = randomUUID(); // never a real key: the network is stubbed
let runs = 0;

function run(args: string[], models = "gemini-3-pro-image", key = ephemeralKey, extra: Record<string, string> = {}) {
  const dir = join(tmp, String(++runs));
  const log = `${dir}.log`;
  const p = spawnSync(process.execPath, ["--import", stub, join(here, "generate-heroes.mjs"), "edit", "--out", dir, ...args], {
    encoding: "utf8",
    env: { ...process.env, GEMINI_API_KEY: key, GOOGLE_API_KEY: "", STUB_LOG: log, STUB_MODELS: models, HERO_RETRY_MS: "0", ...extra },
  });
  const calls: Entry[] = existsSync(log) ? readFileSync(log, "utf8").trim().split("\n").map((l) => JSON.parse(l)) : [];
  return { status: p.status, stderr: p.stderr, calls, files: existsSync(dir) ? readdirSync(dir).sort() : [] };
}

try {
  const top = join(tmp, "top.png");
  const side = join(tmp, "side.jpg");
  const gif = join(tmp, "tub.gif");
  writeFileSync(top, "top");
  writeFileSync(side, "side");
  writeFileSync(gif, "gif");
  const refs = ["--refs", `${top},${side}`];

  // 1. Bad input stops before any request.
  const bad: [string, ReturnType<typeof run>, RegExp][] = [
    ["no key", run(refs, undefined, ""), /Set GEMINI_API_KEY/],
    ["no refs", run([]), /needs --refs/],
    ["wrong file type", run(["--refs", gif]), /use a png, jpg or webp/],
    ["unknown frame", run([...refs, "--frames", "tablet"]), /unknown --frames tablet/],
    ["Imagen chosen by hand", run([...refs, "--model", "imagen-4.0-ultra-generate-001", "--frames", "desktop"]), /can't edit from reference images/],
    ["unknown slug", run([...refs, "--only", "nope"]), /no edit matches --only nope/],
    ["known and unknown slug", run([...refs, "--only", "hot-tubs-calspas,nope"]), /no edit matches --only nope/],
    ...["0", "-1", "1.5", "abc"].map((n): [string, ReturnType<typeof run>, RegExp] => [`--variants ${n}`, run([...refs, "--variants", n]), /--variants must be a whole number/]),
  ];
  for (const [label, r, message] of bad) {
    assert.equal(r.status, 1, `${label}: must fail`);
    assert.match(r.stderr, message, label);
    assert.deepEqual(r.calls, [], `${label}: must not make a request`);
  }

  // 2 and 3. Both frames, from the live heroes, with the references attached.
  const ok = run([...refs, "--only", "hot-tubs-calspas"], "imagen-4.0-ultra-generate-001,gemini-2.5-flash-image,gemini-3-pro-image-preview,gemini-3-pro-image");
  assert.equal(ok.status, 0, ok.stderr);
  assert.deepEqual(ok.files, ["hot-tubs-calspas-1.png", "hot-tubs-calspas-phone-1.png"]);
  const live = "https://res.cloudinary.com/tolowa-studio/image/upload/f_jpg,q_95/seasonally-living/hero";
  assert.deepEqual(ok.calls.filter((c) => c.kind === "base").map((c) => c.url), [`${live}/hot-tubs`, `${live}/hot-tubs-phone`]);
  const sent = ok.calls.filter((c) => c.kind === "generate");
  assert.equal(sent.length, 2);
  for (const [aspect, base] of [["16:9", "hot-tubs"], ["9:16", "hot-tubs-phone"]]) {
    const call = sent.find((c) => c.body?.generationConfig.imageConfig.aspectRatio === aspect);
    assert.ok(call?.body, `no ${aspect} request`);
    const parts = call.body.contents[0].parts;
    assert.deepEqual(
      parts.slice(0, -1).map((p) => p.inlineData),
      [
        { mimeType: "image/jpeg", data: b64(`base:${base}`) },
        { mimeType: "image/png", data: b64("top") },
        { mimeType: "image/jpeg", data: b64("side") },
      ],
      `${aspect}: base frame, then references in order`,
    );
    // The prompt comes last, names the product, and keeps the scene around it.
    const prompt = parts.at(-1)?.text ?? "";
    assert.match(prompt, /Replace the hot tub in the first image with that exact model/, `${aspect}: replaces the tub`);
    assert.match(prompt, /Cal Spas Platinum LaJolla PL-894L/, `${aspect}: names the model`);
    assert.match(prompt, /same spot, footprint, perspective and scale on the deck/, `${aspect}: keeps the tub's place`);
    const kept = prompt.match(/Keep everything else in the first image unchanged: ([^.]+)\./)?.[1] ?? "";
    for (const part of ["deck", "snow", "railing", "house", "orchard", "river", "hills", "sky", "camera position", "light", "colour grade"]) {
      assert.ok(kept.includes(part), `${aspect}: the prompt must keep the ${part}`);
    }
    assert.equal(call.model, "gemini-3-pro-image", "the stable model is preferred");
  }

  // 4. Imagen can't edit: skip it for a Gemini model, or stop when there is none.
  const fallback = run([...refs, "--frames", "desktop"], "imagen-4.0-ultra-generate-001,gemini-2.5-flash-image");
  assert.equal(fallback.status, 0, fallback.stderr);
  assert.deepEqual(fallback.calls.filter((c) => c.kind === "generate").map((c) => c.model), ["gemini-2.5-flash-image"]);
  const none = run([...refs, "--frames", "desktop"], "imagen-4.0-ultra-generate-001");
  assert.equal(none.status, 1, "an Imagen-only key must fail");
  assert.match(none.stderr, /no image model that can do the job/);

  // 5. A run that stays short of its images fails loudly.
  const failed = run([...refs, "--frames", "desktop"], "gemini-3-pro-image", ephemeralKey, { STUB_FAIL: "1" });
  assert.equal(failed.status, 1, "failed generation must exit nonzero");
  assert.match(failed.stderr, /1 of 1 images failed/);
  assert.equal(failed.calls.filter((c) => c.kind === "generate").length, 3, "three attempts");
  assert.deepEqual(failed.files, []);

  console.log("check-sl-135-hero-edit: validation, live base frames, request payload, model choice and failures; ok");
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
