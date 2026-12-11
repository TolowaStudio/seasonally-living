// SL-90: Cloudinary venting renders + explorer rendered-look upgrade.
// Run: node --experimental-strip-types scripts/check-sl-90-venting.ts
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { CLOUDINARY_BASE } from "../src/lib/cloudinary.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const VENTING_PHOTOREAL_INSTALLED_ID = "seasonally-living/venting/photoreal-installed";
const VENTING_EXPLODED_FLYOUTS_ID = "seasonally-living/venting/exploded-flyouts";

function ventingRenderUrl(publicId: string, width: number): string {
  return `${CLOUDINARY_BASE}/f_auto,q_auto,c_limit,w_${width}/${publicId}`;
}

function readSrc(rel: string): string {
  return readFileSync(join(root, rel), "utf8");
}

function srcTree(): string {
  const paths = [
    "src/app/venting/page.tsx",
    "src/components/VentingInstalledShowcase.tsx",
    "src/components/VentingExplodedPoster.tsx",
    "src/components/VentingExplorerSection.tsx",
    "src/components/VentingChimneyExplorer.tsx",
    "src/lib/sl-90-venting-renders.ts",
    "src/lib/venting-chimney-3d.ts",
  ];
  return paths.map((p) => readSrc(p)).join("\n");
}

function extractExplorerVisualBlock(sectionSrc: string): string {
  const start = sectionSrc.indexOf("function ExplorerVisual");
  assert.ok(start >= 0, "ExplorerVisual block present");
  const end = sectionSrc.indexOf("export default function VentingExplorerSection", start);
  assert.ok(end > start, "ExplorerVisual bounded");
  return sectionSrc.slice(start, end);
}

function extractExplorerInitBody(explorerSrc: string): string {
  const start = explorerSrc.indexOf("useEffect(() => {\n    const mount = mountRef.current;");
  assert.ok(start >= 0, "explorer mount effect present");
  const end = explorerSrc.indexOf("\n  }, []);", start);
  assert.ok(end > start, "explorer mount effect closed");
  return explorerSrc.slice(start, end);
}

function extractMaterialFn(chimneySrc: string): string {
  const start = chimneySrc.indexOf("export function ventingPartRenderMaterial");
  assert.ok(start >= 0, "ventingPartRenderMaterial present");
  const end = chimneySrc.indexOf("export function buildPartGroup", start);
  assert.ok(end > start, "material fn bounded before buildPartGroup");
  return chimneySrc.slice(start, end);
}

const allSrc = srcTree();
assert.doesNotMatch(allSrc, /venting-photoreal-installed\.png/, "must not reference local photoreal PNG");
assert.doesNotMatch(allSrc, /venting-exploded-flyouts\.png/, "must not reference local flyouts PNG");

const photorealUrl = ventingRenderUrl(VENTING_PHOTOREAL_INSTALLED_ID, 1200);
const flyoutsUrl = ventingRenderUrl(VENTING_EXPLODED_FLYOUTS_ID, 1200);
assert.match(photorealUrl, /res\.cloudinary\.com\/tolowa-studio\/image\/upload\/f_auto,q_auto,c_limit,w_1200\//);
assert.match(flyoutsUrl, /res\.cloudinary\.com\/tolowa-studio\/image\/upload\/f_auto,q_auto,c_limit,w_1200\//);

const rendersLib = readSrc("src/lib/sl-90-venting-renders.ts");
const photorealAltMatch = rendersLib.match(
  /export const VENTING_PHOTOREAL_INSTALLED_ALT\s*=\s*\n\s*"([^"]+)"/,
);
const flyoutsAltMatch = rendersLib.match(/export const VENTING_EXPLODED_FLYOUTS_ALT\s*=\s*\n\s*"([^"]+)"/);
assert.ok(photorealAltMatch, "photoreal alt export present");
assert.ok(flyoutsAltMatch, "flyouts alt export present");
const VENTING_PHOTOREAL_INSTALLED_ALT = photorealAltMatch![1];
const VENTING_EXPLODED_FLYOUTS_ALT = flyoutsAltMatch![1];

assert.match(VENTING_PHOTOREAL_INSTALLED_ALT, /chimney cap/i);
assert.match(VENTING_PHOTOREAL_INSTALLED_ALT, /DuraTech chimney pipe/i);
assert.match(VENTING_PHOTOREAL_INSTALLED_ALT, /storm collar/i);
assert.match(VENTING_PHOTOREAL_INSTALLED_ALT, /roof flashing/i);
assert.match(VENTING_PHOTOREAL_INSTALLED_ALT, /Class A/i);

assert.match(VENTING_EXPLODED_FLYOUTS_ALT, /twelve/i);
assert.match(VENTING_EXPLODED_FLYOUTS_ALT, /DuraTech Class A/i);
assert.match(VENTING_EXPLODED_FLYOUTS_ALT, /official name/i);

const page = readSrc("src/app/venting/page.tsx");
assert.match(page, /VentingInstalledShowcase/, "photoreal showcase on /venting");
assert.match(page, /VentingScrollAssembly[\s\S]*VentingInstalledShowcase[\s\S]*VentingExplorerSection/, "showcase between scroll and explorer");

const showcase = readSrc("src/components/VentingInstalledShowcase.tsx");
assert.match(showcase, /VENTING_PHOTOREAL_INSTALLED_ID/, "showcase uses Cloudinary public id");
assert.match(showcase, /VENTING_PHOTOREAL_INSTALLED_ALT/, "showcase uses spec alt text");

const poster = readSrc("src/components/VentingExplodedPoster.tsx");
assert.match(poster, /VENTING_EXPLODED_FLYOUTS_ID/, "poster uses Cloudinary public id");
assert.match(poster, /VENTING_EXPLODED_FLYOUTS_ALT/, "poster uses spec alt text");

const sectionSrc = readSrc("src/components/VentingExplorerSection.tsx");
const visualBlock = extractExplorerVisualBlock(sectionSrc);
assert.match(visualBlock, /if \(!canWebgl\)/, "WebGL fallback branch present");
assert.match(
  visualBlock,
  /VentingExplodedPoster[\s\S]*vent-explorer-poster--fallback/,
  "no-WebGL path renders exploded poster",
);
assert.doesNotMatch(visualBlock, /return null/, "explorer section must not vanish when WebGL is off");

const explorerSrc = readSrc("src/components/VentingChimneyExplorer.tsx");
const initBody = extractExplorerInitBody(explorerSrc);
assert.match(initBody, /ventingPartRenderMaterial\(id\)/, "per-part materials wired in explorer");
assert.match(initBody, /RoomEnvironment/, "environment lighting for metal reflections");
assert.match(initBody, /shadowMap\.enabled = true/, "soft shadows enabled");
assert.match(initBody, /scene\.environment/, "IBL environment on scene");

const materialFn = extractMaterialFn(readSrc("src/lib/venting-chimney-3d.ts"));
assert.match(materialFn, /appliance-adapter/, "matte black appliance adapter material");
assert.match(materialFn, /connector-pipe/, "matte black connector material");
assert.match(materialFn, /flashing/, "weathered flashing material");
assert.match(materialFn, /storm-collar/, "weathered storm collar material");
assert.match(materialFn, /metalness/, "PBR metalness tuning present");

console.log("check-sl-90-venting: ok");