// SL-90: /venting showcase renders + explorer rendered look; WebGL fallback keeps exploded poster.
// Run: node --experimental-strip-types scripts/check-sl-90-venting.ts
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { VENTING_SHOWCASE } from "../src/content/venting-showcase.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const pageSrc = readFileSync(join(root, "src/app/venting/page.tsx"), "utf8");
const showcaseSrc = readFileSync(join(root, "src/components/VentingInstalledShowcase.tsx"), "utf8");
const showcaseData = readFileSync(join(root, "src/content/venting-showcase.ts"), "utf8");
const sectionSrc = readFileSync(join(root, "src/components/VentingExplorerSection.tsx"), "utf8");
const chimney3d = readFileSync(join(root, "src/lib/venting-chimney-3d.ts"), "utf8");
const explorerSrc = readFileSync(join(root, "src/components/VentingChimneyExplorer.tsx"), "utf8");

function assertCloudinaryPipeline(src: string, label: string): void {
  assert.doesNotMatch(src, /\.png["'`]/, `${label} must not reference raw PNG paths`);
  assert.doesNotMatch(src, /briefs\/assets-sl90/, `${label} must not reference coordinator asset paths`);
  assert.match(src, /seasonally-living\/venting\//, `${label} uses Cloudinary venting public IDs`);
}

function assertSl90Contract(): void {
  assert.match(pageSrc, /VentingInstalledShowcase/, "/venting includes photoreal installed showcase");
  assert.match(showcaseSrc, /photorealInstalled\.image/, "showcase uses Cloudinary photoreal id");
  assert.match(showcaseSrc, /photorealInstalled\.alt/, "showcase sets photoreal alt text");
  assertCloudinaryPipeline(showcaseData, "venting-showcase data");

  assert.match(sectionSrc, /VENTING_SHOWCASE/, "explorer section imports showcase image constants");
  assert.match(sectionSrc, /explodedFlyouts\.image/, "explorer section shows exploded poster");
  assert.match(sectionSrc, /explodedFlyouts\.alt/, "exploded poster has alt text");
  assert.doesNotMatch(
    sectionSrc,
    /if \(!canWebgl\)\s*\{\s*return null/,
    "WebGL-unavailable path must still render the section (poster fallback)",
  );
  assert.match(sectionSrc, /subscribeClientHydrated/, "WebGL branch waits for client hydration before no-WebGL UI");
  assert.match(sectionSrc, /staticFallback/, "static poster mode only after probe");
  assert.match(sectionSrc, /vent-explorer-visuals--static/, "static layout when WebGL is off");
  assert.doesNotMatch(
    sectionSrc,
    /role="status"[\s\S]*Interactive 3D needs WebGL/,
    "no live-region false WebGL failure before probe",
  );
  assert.doesNotMatch(sectionSrc, /briefs\/assets-sl90/, "explorer section must not reference local asset bundle");

  assert.match(showcaseData, /composite shingle roof/i, "photoreal alt describes roof covering accurately");
  assert.match(showcaseData, /chimney cap/i, "photoreal alt names chimney cap");
  assert.match(showcaseData, /storm collar/i, "photoreal alt names storm collar");
  assert.match(showcaseData, /roof flashing/i, "photoreal alt names roof flashing");
  assert.match(showcaseData, /chimney pipe/i, "photoreal alt names chimney pipe");
  assert.match(showcaseData, /twelve DuraTech/i, "exploded alt describes labeled 12-part diagram");

  assert.match(chimney3d, /export function createExplorerPartMaterial/, "per-part explorer materials exported");
  assert.match(explorerSrc, /createExplorerPartMaterial/, "explorer applies per-part materials");
  assert.match(explorerSrc, /shadowMap\.enabled\s*=\s*true/, "soft shadows enabled on renderer");
  assert.match(explorerSrc, /castShadow\s*=\s*true/, "stack meshes cast shadows");

  assert.equal(
    VENTING_SHOWCASE.photorealInstalled.image,
    "seasonally-living/venting/photoreal-installed",
  );
  assert.equal(VENTING_SHOWCASE.explodedFlyouts.image, "seasonally-living/venting/exploded-flyouts");
}

function assertMutationFails(fn: () => void, label: string): void {
  try {
    fn();
    assert.fail(`mutation should fail: ${label}`);
  } catch (err) {
    assert.ok(err instanceof assert.AssertionError, `mutation ${label} threw`);
  }
}

assertSl90Contract();

const noExplodedPoster = sectionSrc.replace(/\s*<VentingExplodedPoster prominent=\{!canWebgl\} \/>\n/, "");
assertMutationFails(
  () => assert.match(noExplodedPoster, /explodedFlyouts\.image/, "explorer section shows exploded poster"),
  "MUTATION remove exploded poster",
);

const removeShowcaseFromPage = pageSrc.replace(/<VentingInstalledShowcase \/>\s*\n?/, "");
assertMutationFails(
  () => assert.match(removeShowcaseFromPage, /VentingInstalledShowcase/, "/venting includes photoreal installed showcase"),
  "MUTATION remove installed showcase from page",
);

const singleMaterial = explorerSrc.replace(/createExplorerPartMaterial\(id\)/, "baseMat");
assertMutationFails(
  () => assert.match(singleMaterial, /createExplorerPartMaterial/, "explorer applies per-part materials"),
  "MUTATION revert to single base material",
);

console.log("check-sl-90-venting: ok");