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
const globalsCss = readFileSync(join(root, "src/app/globals.css"), "utf8");

function assertCloudinaryPipeline(src: string, label: string): void {
  assert.doesNotMatch(src, /\.png["'`]/, `${label} must not reference raw PNG paths`);
  assert.doesNotMatch(src, /briefs\/assets-sl90/, `${label} must not reference coordinator asset paths`);
  assert.match(src, /seasonally-living\/venting\//, `${label} uses Cloudinary venting public IDs`);
}

function assertSl90Contract(): void {
  assert.match(pageSrc, /<VentingInstalledShowcase\s*\/>/, "/venting includes photoreal installed showcase");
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
  assert.match(sectionSrc, /mount3d/, "3D mounts only after hydration and positive WebGL probe");
  assert.match(
    sectionSrc,
    /mount3d \?[\s\S]*VentingChimneyExplorer/,
    "Three.js chunk loads only when mount3d is true",
  );
  assert.match(sectionSrc, /staticFallback/, "static poster mode only after probe");
  assert.match(sectionSrc, /vent-explorer-visuals--static/, "static layout when WebGL is off");
  assert.doesNotMatch(
    sectionSrc,
    /role="status"[\s\S]*Interactive 3D needs WebGL/,
    "no live-region false WebGL failure before probe",
  );
  assert.doesNotMatch(sectionSrc, /briefs\/assets-sl90/, "explorer section must not reference local asset bundle");
  assert.match(globalsCss, /\.vent-explorer-visuals\s*\{[\s\S]*grid-template-columns:\s*1fr/, "canvas and poster stack for readable widths");

  assert.match(showcaseData, /composite shingle roof/i, "photoreal alt describes roof covering accurately");
  assert.match(showcaseData, /chimney cap/i, "photoreal alt names chimney cap");
  assert.match(showcaseData, /storm collar/i, "photoreal alt names storm collar");
  assert.match(showcaseData, /roof flashing/i, "photoreal alt names roof flashing");
  assert.match(showcaseData, /chimney pipe/i, "photoreal alt names chimney pipe");
  assert.match(showcaseData, /twelve DuraTech/i, "exploded alt describes labeled 12-part diagram");

  assert.match(chimney3d, /export function createExplorerPartMaterial/, "per-part explorer materials exported");
  assert.match(
    explorerSrc,
    /buildPartGroup\(id,\s*createExplorerPartMaterial\(id\)\)/,
    "explorer applies per-part materials at build site",
  );
  assert.match(explorerSrc, /RoomEnvironment/, "metallic parts get scene.environment for PBR");
  assert.match(explorerSrc, /shadowMap\.enabled\s*=\s*true/, "soft shadows enabled on renderer");
  assert.match(explorerSrc, /castShadow\s*=\s*true/, "stack meshes cast shadows");

  assert.equal(
    VENTING_SHOWCASE.photorealInstalled.image,
    "seasonally-living/venting/photoreal-installed",
  );
  assert.equal(VENTING_SHOWCASE.explodedFlyouts.image, "seasonally-living/venting/exploded-flyouts");
}

assertSl90Contract();

const noExplodedPoster = sectionSrc.replace(/\s*<VentingExplodedPoster prominent=\{staticFallback\} \/>\n/, "");
assert.throws(
  () => assert.match(noExplodedPoster, /<VentingExplodedPoster\b/, "exploded poster mounted in section"),
  assert.AssertionError,
  "MUTATION remove exploded poster mount",
);

const removeShowcaseFromPage = pageSrc.replace(/<VentingInstalledShowcase \/>\s*\n?/, "");
assert.throws(
  () =>
    assert.match(
      removeShowcaseFromPage,
      /<VentingInstalledShowcase\s*\/>/,
      "/venting includes photoreal installed showcase",
    ),
  assert.AssertionError,
  "MUTATION remove installed showcase from page",
);

const singleMaterial = explorerSrc.replace(
  /buildPartGroup\(id,\s*createExplorerPartMaterial\(id\)\)/,
  "buildPartGroup(id, baseMat)",
);
assert.throws(
  () =>
    assert.match(
      singleMaterial,
      /buildPartGroup\(id,\s*createExplorerPartMaterial\(id\)\)/,
      "explorer applies per-part materials at build site",
    ),
  assert.AssertionError,
  "MUTATION revert to single base material",
);

console.log("check-sl-90-venting: ok");