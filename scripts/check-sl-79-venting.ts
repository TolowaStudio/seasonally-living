// Run: node --experimental-strip-types scripts/check-sl-79-venting.ts   (SL-79)
// Phase 2: Three.js explorer on /venting — lazy bundle, shared venting-parts data, WebGL fallback.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { VENTING_PARTS_BY_ORDER } from "../src/content/venting-parts.ts";
import { stackPartIds } from "../src/lib/venting-chimney-3d.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as {
  dependencies?: Record<string, string>;
};
assert.ok(pkg.dependencies?.three, "three.js dependency for explorer");

assert.equal(stackPartIds().length, 12, "3D stack covers all core parts");
assert.deepEqual(
  stackPartIds().map((id) => VENTING_PARTS_BY_ORDER.find((p) => p.id === id)?.stackOrder),
  VENTING_PARTS_BY_ORDER.map((p) => p.stackOrder),
  "3D stack order matches venting-parts",
);

const ventingPage = readFileSync(join(root, "src/app/venting/page.tsx"), "utf8");
assert.match(ventingPage, /VentingExplorerSection/, "/venting renders 3D explorer section after scroll assembly");
assert.match(
  ventingPage,
  /VentingScrollAssembly[\s\S]*VentingExplorerSection/,
  "scroll assembly leads into explorer",
);

const sectionSrc = readFileSync(join(root, "src/components/VentingExplorerSection.tsx"), "utf8");
assert.match(sectionSrc, /dynamic\s*\(/, "explorer lazy-loads the WebGL bundle");
assert.match(sectionSrc, /ssr:\s*false/, "Three.js chunk is client-only");
assert.match(sectionSrc, /probeWebglAvailable/, "graceful skip when WebGL is unavailable");
const probeSrc = readFileSync(join(root, "src/lib/webgl-probe.ts"), "utf8");
assert.match(probeSrc, /let cached/, "WebGL probe result is cached once, not per render");
assert.match(sectionSrc, /VENTING_PARTS_BY_ORDER/, "part picker reads shared data module");

const uiSrc = readFileSync(join(root, "src/components/VentingExplorerUi.tsx"), "utf8");
assert.match(uiSrc, /part\.officialName/, "teaching card uses officialName from data");
assert.match(uiSrc, /part\.job/, "teaching card uses job from data");
assert.match(uiSrc, /part\.failureMode/, "teaching card uses failureMode from data");
assert.doesNotMatch(
  uiSrc,
  /Smoke spillage at the joint/,
  "no duplicated part copy in explorer UI",
);

const explorerSrc = readFileSync(join(root, "src/components/VentingChimneyExplorer.tsx"), "utf8");
assert.match(
  explorerSrc,
  /sceneRef\.current\s*=\s*\{[\s\S]*?\};\s*\n\s*setSceneReady\(true\)/,
  "mount marks scene ready after scene init so selection/explode sync runs",
);
assert.match(
  explorerSrc,
  /if \(!sceneReady\) return;\s*\n\s*applyExplode/,
  "explode sync waits for sceneReady",
);
assert.match(
  explorerSrc,
  /if \(!sceneReady\) return;\s*\n\s*applySelection/,
  "highlight sync waits for sceneReady",
);
assert.match(explorerSrc, /OrbitControls/, "orbit controls for mouse and touch");
assert.match(explorerSrc, /pointerdown/, "click/tap selection on canvas");
assert.match(explorerSrc, /explodeSpacing/, "explode along stack axis");
assert.match(explorerSrc, /sceneReady/, "explode/highlight sync after Three.js scene is ready");

const assemblySrc = readFileSync(join(root, "src/components/VentingScrollAssembly.tsx"), "utf8");
assert.match(assemblySrc, /data-part=\{part\.id\}/, "intersection observer targets step wrapper with data-part");

console.log("check-sl-79-venting: ok");