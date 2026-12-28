#!/usr/bin/env node
// Cinematic hero art for every main section (TS-5055).
//
// Generates each hero twice, a 16:9 desktop frame and a 9:16 phone frame, with Google's image models
// (Gemini API), then optionally uploads the picks to Cloudinary as seasonally-living/hero/<slug> and
// seasonally-living/hero/<slug>-phone. The prompts live here so the art is reproducible and reviewable.
//
// Every image is AI-generated and is never presented as a real customer's home or a real install.
// Prompts ask for no logos or readable text, so no brand is implied.
//
//   GEMINI_API_KEY=... node scripts/generate-heroes.mjs generate [--out dir] [--only home,fireplaces] [--model id] [--variants 2]
//   GEMINI_API_KEY=... node scripts/generate-heroes.mjs edit --only hot-tubs-calspas --refs photo1.png,photo2.png [--out dir] [--variants 3]
//     (keeps an existing hero scene and swaps the product in it, from manufacturer reference photos; see EDITS)
//   CLOUDINARY_URL=cloudinary://key:secret@tolowa-studio node scripts/generate-heroes.mjs upload --out dir [--pick home=2,fireplaces=1]
//   GEMINI_API_KEY=... node scripts/generate-heroes.mjs models     (lists the image models this key can use)

import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const API = "https://generativelanguage.googleapis.com/v1beta";
// Best photorealism first. The first one the key can see is used unless --model is given.
const PREFERRED = ["gemini-3-pro-image", "gemini-3-pro-image-preview", "imagen-4.0-ultra-generate-001", "imagen-4.0-generate-001", "gemini-2.5-flash-image", "gemini-2.5-flash-image-preview"];

// The look shared by every frame: one place, one light, one film stock.
const LOOK =
  "Photorealistic architectural photograph, shot on a full-frame camera with a 35mm lens, natural colour grade, " +
  "soft cinematic contrast, fine film grain, true-to-life materials. North Central Washington, the Wenatchee Valley: " +
  "dark brown-grey columnar basalt cliffs (never red rock, never sandstone, not a desert canyon) and tan, sage-green sagebrush hills, rows of apple and pear orchards, the wide Columbia River, the Cascade foothills " +
  "beyond. Evening light. One single continuous photograph, never a collage, split screen, panels or borders. No people unless stated, no text, no logos, no watermarks, no brand names, no signage.";

const HEROES = [
  {
    slug: "home",
    scene:
      "Wide establishing shot at blue hour of a gorgeous custom mountain-modern home on a gentle slope above the Columbia River in " +
      "Wenatchee, Washington. Warm cedar siding, black steel window frames, a standing-seam metal roof, a tall stone chimney. " +
      "Floor-to-ceiling windows glow amber; inside, a modern wood-burning fireplace is lit and its firelight spills across the room. " +
      "On a generous cedar deck in the foreground a square hot tub steams softly in the cool air, its water lit a gentle blue-white. " +
      "Rows of apple trees run down the hill to the wide, calm river. Across the water rise rounded tan and olive hills of dry grass " +
      "and sagebrush, capped by dark brown basalt rimrock like Saddle Rock, with a faint line of snow on the distant Cascade " +
      "foothills. Cool blue-violet sky with the last soft peach glow on the horizon. The rock is dark basalt brown and grey, not " +
      "red, orange or pink; the land reads as the Pacific Northwest's dry east side, not the desert Southwest. Calm, inviting, quiet.",
    phone:
      "Vertical composition: the glowing windows and fireplace of the home in the upper middle, the steaming hot tub on the " +
      "cedar deck in the middle, orchard rows and the river valley with brown basalt rimrock across the top.",
  },
  {
    slug: "fireplaces",
    scene:
      "Interior at blue hour: a calm, beautifully furnished great room in a Wenatchee Valley home. A modern steel wood stove with a large " +
      "glass door burns a bright, clean fire on a stone hearth; a neat stack of split wood beside it. Huge windows behind look out over " +
      "snow-dusted orchards and the Columbia River valley under a deep blue winter sky. Warm firelight on wood floors, wool throws, a reading chair.",
    phone:
      "Vertical composition: the wood stove and its fire filling the lower half, the tall window and the blue winter valley above it.",
  },
  {
    slug: "fireplaces-gas-electric",
    scene:
      "Interior at dusk: a modern living room with a long, linear gas fireplace set into a textured plaster wall, a clean row of flame. " +
      "A wall of glass looks out over the Wenatchee Valley, orchards and basalt hills in violet evening light. Minimal, warm, uncluttered.",
    phone: "Vertical composition: the linear fireplace low in the frame, the window and valley view rising above it.",
  },
  {
    slug: "service",
    scene:
      "Exterior on a snowy winter evening: the roofline of a handsome timber and stone mountain home among ponderosa pines near Leavenworth. " +
      "A stainless steel chimney cap on a stone chimney with a soft, clean wisp of wood smoke against a deep blue sky; warm windows glowing " +
      "below; fresh snow on the roof and the trees; the Cascade peaks faint in the distance.",
    phone: "Vertical composition: the chimney and its wisp of smoke rising through the upper frame, glowing windows and snowy roof below.",
  },
  {
    slug: "hearth-supplies",
    scene:
      "Close, warm still life: a crackling fire in a cast-iron wood stove seen through its glass door, a tidy stack of split apple wood, " +
      "leather gloves and a steel poker on a slate hearth, a window behind with a soft winter dusk over orchard hills. Shallow depth of field.",
    phone: "Vertical composition: the stove door and its fire at the centre, split wood stacked below, a soft dusk window above.",
  },
  {
    slug: "hot-tubs",
    scene:
      "Winter twilight on a cedar deck high above the Wenatchee Valley: a hot tub steams into the cold air, its water glowing softly; snow " +
      "on the deck rail and on the orchard rows below; the Columbia River and snow-dusted basalt hills in blue light; the warm windows of " +
      "the home just out of frame cast amber light across the snow. A folded towel and two mugs on the deck edge. Peaceful, inviting.",
    phone: "Vertical composition: the steaming hot tub in the lower half, the snowy orchard valley and twilight sky above.",
  },
  {
    slug: "swim-spas",
    scene:
      "Late summer evening on a stone terrace above Lake Chelan: a long swim spa set flush into the terrace, its water calm and glowing, " +
      "lounge chairs and potted grasses beside it; vineyard rows and dry golden hills fall away to the deep blue lake and the mountains in soft " +
      "golden-hour light.",
    phone: "Vertical composition: the swim spa running up the frame from the bottom edge, the lake and golden hills at the top.",
  },
  {
    slug: "pre-owned",
    scene:
      "A welcoming family backyard in East Wenatchee at golden hour in early autumn: a hot tub on a simple paver patio beside a well-kept " +
      "lawn, string lights just coming on, a cedar fence, an apple tree heavy with fruit, and the basalt hills of the valley glowing gold behind. " +
      "Lived-in, warm, attainable, beautiful.",
    phone: "Vertical composition: the hot tub on the patio in the lower half, apple tree and glowing hills above.",
  },
  {
    slug: "pools",
    scene:
      "Blue hour in summer: a modern home in the Wenatchee foothills with a rectangular swimming pool glowing turquoise, a stone deck and " +
      "low landscape lighting; sagebrush hills and orchards fall away to the Columbia River valley under a lavender sky.",
    phone: "Vertical composition: the glowing pool leading in from the bottom edge, the home and the valley sky above.",
  },
  {
    slug: "spa-care",
    scene:
      "Close and calm at golden hour: clear, gently rippling hot tub water catching warm sunlight, wisps of steam, a folded white towel on " +
      "the cedar edge; out of focus behind, orchard rows and the Wenatchee hills in gold.",
    phone: "Vertical composition: rippling water and steam filling the lower two thirds, soft golden hills above.",
  },
  {
    slug: "builders",
    scene:
      "Dusk at a newly finished contemporary home in the hills above Wenatchee: board-formed concrete, cedar and glass; a double-sided " +
      "fireplace glows through the glass in the main room; a hot tub on the lower terrace; clean new landscaping; the Columbia River valley " +
      "and basalt cliffs behind in fading light. Architectural magazine quality.",
    phone: "Vertical composition: the glowing glass and fireplace of the home stacked above the lower terrace and its hot tub.",
  },
  {
    slug: "about",
    scene:
      "Golden hour over the Wenatchee Valley in spring: rows of blossoming apple orchards in the foreground, arrowleaf balsamroot in yellow " +
      "bloom on the sagebrush hillside, the wide Columbia River curving through the valley, the town's lights just coming on, the Cascade " +
      "peaks with snow in the distance. A place you'd want to call home.",
    phone: "Vertical composition: balsamroot and orchard rows in the foreground, the river and the snow peaks rising above.",
  },
  {
    slug: "visit",
    scene:
      "Warm evening light on the Wenatchee Valley in autumn: a quiet country road lined with orchards in gold and red leading toward the " +
      "town and the river, basalt hills glowing in the last sun, a calm and inviting sense of arriving somewhere friendly.",
    phone: "Vertical composition: the orchard road leading up the frame toward the glowing hills.",
  },
];

// Edits of an existing hero: same scene, new product. The base frames are the live Cloudinary heroes, and --refs are
// the manufacturer's own photos of the exact model, so the tub in the frame matches one we can sell.
const EDITS = [
  {
    slug: "hot-tubs-calspas",
    base: "hot-tubs",
    prompt:
      "The first image is the photograph to edit. The other images are manufacturer reference photos of one hot tub, the Cal Spas " +
      "Platinum LaJolla PL-894L. Replace the hot tub in the first image with that exact model, brand new and spotless: match its shell " +
      "shape, lounger and captain seats, rows of stainless steel jets, lit waterfall, headrest pillows, rim, control panel and " +
      "modern horizontal-panel cabinet from the references. Choose a light silver-white shell and a grey cabinet. Fit it to the same spot, " +
      "footprint, perspective and scale on the deck, at its true size of 93 by 93 by 40.5 inches. The water is clear, softly lit from within, " +
      "with gentle steam. Keep everything else in the first image unchanged: the deck, snow, railing, towel, mugs, house, windows, orchard, " +
      "river, hills, sky, camera position, light and colour grade. The new tub takes the scene's own light: cool blue twilight on one side, " +
      "amber window light on the other, natural contact shadows on the snow. Photorealistic, one single continuous photograph. " +
      "No people, no added text, no watermark.",
  },
];

const args = process.argv.slice(2);
const cmd = args[0];
const opt = (name, dflt) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : dflt;
};

// Wait before retry n is n times this; the check script sets it to 0.
const RETRY_MS = Number(process.env.HERO_RETRY_MS ?? 4000);

const key = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;

async function listImageModels() {
  const res = await fetch(`${API}/models?pageSize=1000`, { headers: { "x-goog-api-key": key } });
  if (!res.ok) throw new Error(`models: HTTP ${res.status} ${await res.text()}`);
  const { models = [] } = await res.json();
  return models.map((m) => m.name.replace(/^models\//, "")).filter((n) => /image/.test(n));
}

async function generateOne(model, prompt, aspectRatio, images = []) {
  if (model.startsWith("imagen")) {
    const parameters = { sampleCount: 1, aspectRatio, personGeneration: "allow_adult" };
    if (!model.includes("fast")) parameters.imageSize = "2K";
    const res = await fetch(`${API}/models/${model}:predict`, {
      method: "POST",
      headers: { "x-goog-api-key": key, "content-type": "application/json" },
      body: JSON.stringify({ instances: [{ prompt }], parameters }),
    });
    if (!res.ok) throw new Error(`${model}: HTTP ${res.status} ${(await res.text()).slice(0, 400)}`);
    const j = await res.json();
    const b64 = j.predictions?.[0]?.bytesBase64Encoded;
    if (!b64) throw new Error(`${model}: no image returned ${JSON.stringify(j).slice(0, 300)}`);
    return Buffer.from(b64, "base64");
  }
  const imageConfig = { aspectRatio };
  if (model.startsWith("gemini-3")) imageConfig.imageSize = "2K";
  const res = await fetch(`${API}/models/${model}:generateContent`, {
    method: "POST",
    headers: { "x-goog-api-key": key, "content-type": "application/json" },
    body: JSON.stringify({ contents: [{ parts: [...images.map((inlineData) => ({ inlineData })), { text: prompt }] }], generationConfig: { responseModalities: ["IMAGE"], imageConfig } }),
  });
  if (!res.ok) throw new Error(`${model}: HTTP ${res.status} ${(await res.text()).slice(0, 400)}`);
  const j = await res.json();
  const part = j.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
  if (!part) throw new Error(`${model}: no image returned ${JSON.stringify(j).slice(0, 300)}`);
  return Buffer.from(part.inlineData.data, "base64");
}

const MIME = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp" };
function readImage(file) {
  const mimeType = MIME[file.split(".").pop().toLowerCase()];
  if (!mimeType) throw new Error(`${file}: use a png, jpg or webp`);
  return { mimeType, data: readFileSync(file).toString("base64") };
}

/** The live hero frame, as a full-size JPEG, for an edit to start from. */
async function liveFrame(id) {
  const url = `https://res.cloudinary.com/tolowa-studio/image/upload/f_jpg,q_95/seasonally-living/hero/${id}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return { mimeType: "image/jpeg", data: Buffer.from(await res.arrayBuffer()).toString("base64") };
}

/** The items --only names, checked: one unknown slug stops the run instead of being skipped. */
function wantedItems(items, what) {
  const only = opt("only")?.split(",");
  const bad = (only ?? []).filter((slug) => !items.some((x) => x.slug === slug));
  if (bad.length) throw new Error(`no ${what} matches --only ${bad.join(",")}`);
  return only ? items.filter((x) => only.includes(x.slug)) : items;
}

/** --variants, checked: 0 or a typo must not finish "successfully" with no images. */
function wantedVariants() {
  const n = Number(opt("variants", "1"));
  if (!Number.isInteger(n) || n < 1) throw new Error(`--variants must be a whole number of 1 or more, not ${opt("variants")}`);
  return n;
}

/** --frames, checked: an unknown name must not quietly become a desktop frame. */
function wantedFrames() {
  const frames = opt("frames", "desktop,phone").split(",");
  const bad = frames.filter((f) => f !== "desktop" && f !== "phone");
  if (bad.length) throw new Error(`unknown --frames ${bad.join(",")} (use desktop, phone)`);
  return frames;
}

async function edit() {
  if (!key) throw new Error("Set GEMINI_API_KEY");
  if (opt("model")?.startsWith("imagen")) throw new Error(`${opt("model")} can't edit from reference images; use a Gemini image model`);
  const refs = (opt("refs", "") || "").split(",").filter(Boolean).map(readImage);
  if (!refs.length) throw new Error("edit needs --refs photo.png[,photo2.png] (manufacturer photos of the product)");
  const frames = wantedFrames();
  wantedVariants();
  const jobs = [];
  for (const e of wantedItems(EDITS, "edit")) {
    for (const f of frames) {
      const suffix = f === "phone" ? "-phone" : "";
      jobs.push({ name: e.slug + suffix, aspect: f === "phone" ? "9:16" : "16:9", prompt: e.prompt, images: [await liveFrame(e.base + suffix), ...refs] });
    }
  }
  await runJobs(jobs);
}

async function generate() {
  const frames = wantedFrames();
  wantedVariants();
  await runJobs(wantedItems(HEROES, "hero").flatMap((h) =>
    frames.map((f) => ({
      name: h.slug + (f === "phone" ? "-phone" : ""),
      aspect: f === "phone" ? "9:16" : "16:9",
      prompt: `${f === "phone" ? h.phone + " " : ""}${h.scene} ${LOOK}`,
    })),
  ));
}

/** Renders --variants of each { name, aspect, prompt, images? } into --out as <name>-<n>.png. */
async function runJobs(specs) {
  if (!key) throw new Error("Set GEMINI_API_KEY");
  const out = opt("out", "hero-out");
  const variants = wantedVariants();
  mkdirSync(out, { recursive: true });
  let model = opt("model");
  // Imagen can't take reference images, so an edit only considers models that can.
  const canRender = (m) => !m.startsWith("imagen") || !specs.some((s) => s.images?.length);
  if (!model) {
    const have = (await listImageModels()).filter(canRender);
    if (!have.length) throw new Error("this key has no image model that can do the job");
    model = PREFERRED.find((m) => have.includes(m)) ?? have[0];
    console.log(`image models on this key: ${have.join(", ")}`);
  }
  console.log(`using ${model}`);
  const jobs = specs.flatMap((spec) => Array.from({ length: variants }, (_, i) => ({ ...spec, file: join(out, `${spec.name}-${i + 1}.png`) })));
  let ok = 0;
  // Three at a time keeps well inside the per-minute quota.
  for (let i = 0; i < jobs.length; i += 3) {
    await Promise.all(
      jobs.slice(i, i + 3).map(async (j) => {
        if (existsSync(j.file)) return void ok++;
        for (let attempt = 1; attempt <= 3; attempt++) {
          try {
            writeFileSync(j.file, await generateOne(model, j.prompt, j.aspect, j.images));
            ok++;
            console.log(`ok   ${j.file}`);
            return;
          } catch (e) {
            console.log(`fail ${j.file} (try ${attempt}): ${e.message}`);
            await new Promise((r) => setTimeout(r, RETRY_MS * attempt));
          }
        }
      }),
    );
  }
  console.log(`${ok}/${jobs.length} images in ${out}`);
  if (ok < jobs.length) throw new Error(`${jobs.length - ok} of ${jobs.length} images failed`);
}

async function upload() {
  const url = process.env.CLOUDINARY_URL;
  if (!url) throw new Error("Set CLOUDINARY_URL=cloudinary://key:secret@cloud");
  const { username: apiKey, password: secret, hostname: cloud } = new URL(url);
  const out = opt("out", "hero-out");
  // --pick home=2,home-phone=1 chooses a variant; otherwise variant 1.
  const picks = Object.fromEntries((opt("pick", "") || "").split(",").filter(Boolean).map((p) => p.split("=")));
  const names = [...new Set(readdirSync(out).filter((f) => /-\d+\.(png|jpg|jpeg|webp)$/.test(f)).map((f) => f.replace(/-\d+\.\w+$/, "")))];
  for (const name of names) {
    const v = picks[name] ?? "1";
    const file = readdirSync(out).find((f) => f.startsWith(`${name}-${v}.`));
    if (!file) { console.log(`skip ${name}: no variant ${v}`); continue; }
    const public_id = `seasonally-living/hero/${name}`;
    const timestamp = Math.floor(Date.now() / 1000);
    const toSign = `overwrite=true&public_id=${public_id}&timestamp=${timestamp}${secret}`;
    const signature = createHash("sha1").update(toSign).digest("hex");
    const form = new FormData();
    form.set("file", new Blob([readFileSync(join(out, file))]), file);
    form.set("public_id", public_id);
    form.set("overwrite", "true");
    form.set("timestamp", String(timestamp));
    form.set("api_key", decodeURIComponent(apiKey));
    form.set("signature", signature);
    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, { method: "POST", body: form });
    const j = await res.json();
    console.log(res.ok ? `up   ${public_id} <- ${file} (${j.width}x${j.height})` : `FAIL ${public_id}: ${JSON.stringify(j)}`);
  }
}

const run = { generate, edit, upload, models: async () => console.log((await listImageModels()).join("\n")) }[cmd];
if (!run) {
  console.log("usage: generate-heroes.mjs generate|edit|upload|models [--out dir] [--only slugs] [--refs photos] [--model id] [--variants n] [--pick slug=n,...]");
  process.exit(1);
}
run().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
