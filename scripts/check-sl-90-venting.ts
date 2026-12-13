// SL-90: Cloudinary venting renders on /venting (explorer removed SL-92).
// Run: node --experimental-strip-types scripts/check-sl-90-venting.ts
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { CLOUDINARY_BASE } from "../src/lib/cloudinary.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const EXPECTED_PHOTOREAL_ID = "seasonally-living/venting/photoreal-installed";
const EXPECTED_FLYOUTS_ID = "seasonally-living/venting/exploded-flyouts";

function readSrc(rel: string): string {
  return readFileSync(join(root, rel), "utf8");
}

function ventingRenderUrl(publicId: string, width: number): string {
  return `${CLOUDINARY_BASE}/f_auto,q_auto,c_limit,w_${width}/${publicId}`;
}

function extractPublicIdExport(rendersSrc: string, constName: string): string {
  const re = new RegExp(
    `export const ${constName}\\s*=\\s*(?:\n\\s*)?"([^"]+)"`,
  );
  const m = rendersSrc.match(re);
  assert.ok(m, `${constName} export with string literal in sl-90-venting-renders.ts`);
  return m[1];
}

function assertRendersModuleIds(rendersSrc: string): { photorealId: string; flyoutsId: string } {
  const photorealId = extractPublicIdExport(rendersSrc, "VENTING_PHOTOREAL_INSTALLED_ID");
  const flyoutsId = extractPublicIdExport(rendersSrc, "VENTING_EXPLODED_FLYOUTS_ID");
  assert.equal(photorealId, EXPECTED_PHOTOREAL_ID, "source module photoreal public id");
  assert.equal(flyoutsId, EXPECTED_FLYOUTS_ID, "source module flyouts public id");
  return { photorealId, flyoutsId };
}

function assertImageUsesExportedId(componentSrc: string, idConst: string, label: string): void {
  assert.match(
    componentSrc,
    new RegExp(`src=\\{${idConst}\\}`),
    `${label}: Image src must be the exported id constant`,
  );
  assert.doesNotMatch(
    componentSrc,
    /res\.cloudinary\.com/,
    `${label}: must not embed a full Cloudinary delivery URL`,
  );
  assert.doesNotMatch(
    componentSrc,
    /src=\{[`'"]https?:\/\//,
    `${label}: Image src must not be a string URL`,
  );
}

function assertMutationFails(fn: () => void, label: string): void {
  try {
    fn();
    assert.fail(`mutation should fail: ${label}`);
  } catch (err) {
    assert.ok(err instanceof assert.AssertionError, `mutation ${label} threw`);
  }
}

function runSl90Contract(): void {
  const paths = [
    "src/app/venting/page.tsx",
    "src/components/VentingInstalledShowcase.tsx",
    "src/components/VentingExplodedPoster.tsx",
    "src/components/VentingExplodedFlyoutSection.tsx",
    "src/lib/sl-90-venting-renders.ts",
  ];
  const allSrc = paths.map((p) => readSrc(p)).join("\n");
  assert.doesNotMatch(allSrc, /venting-photoreal-installed\.png/, "must not reference local photoreal PNG");
  assert.doesNotMatch(allSrc, /venting-exploded-flyouts\.png/, "must not reference local flyouts PNG");
  assert.doesNotMatch(allSrc, /from\s+["']three/, "venting render surfaces must not import three");

  const rendersLib = readSrc("src/lib/sl-90-venting-renders.ts");
  const { photorealId, flyoutsId } = assertRendersModuleIds(rendersLib);

  const photorealUrl = ventingRenderUrl(photorealId, 1200);
  const flyoutsUrl = ventingRenderUrl(flyoutsId, 1200);
  assert.match(photorealUrl, /res\.cloudinary\.com\/tolowa-studio\/image\/upload\/f_auto,q_auto,c_limit,w_1200\//);
  assert.match(flyoutsUrl, /res\.cloudinary\.com\/tolowa-studio\/image\/upload\/f_auto,q_auto,c_limit,w_1200\//);

  const photorealAltMatch = rendersLib.match(
    /export const VENTING_PHOTOREAL_INSTALLED_ALT\s*=\s*\n\s*"([^"]+)"/,
  );
  const flyoutsAltMatch = rendersLib.match(/export const VENTING_EXPLODED_FLYOUTS_ALT\s*=\s*\n\s*"([^"]+)"/);
  assert.ok(photorealAltMatch, "photoreal alt export present");
  assert.ok(flyoutsAltMatch, "flyouts alt export present");

  assert.match(photorealAltMatch![1], /chimney cap/i);
  assert.match(photorealAltMatch![1], /DuraTech chimney pipe/i);
  assert.match(photorealAltMatch![1], /storm collar/i);
  assert.match(photorealAltMatch![1], /roof flashing/i);
  assert.match(photorealAltMatch![1], /Class A/i);

  assert.match(flyoutsAltMatch![1], /twelve/i);
  assert.match(flyoutsAltMatch![1], /DuraTech Class A/i);
  assert.match(flyoutsAltMatch![1], /official name/i);

  const page = readSrc("src/app/venting/page.tsx");
  assert.match(page, /VentingInstalledShowcase/, "photoreal showcase on /venting");
  assert.match(
    page,
    /VentingScrollAssembly[\s\S]*VentingInstalledShowcase[\s\S]*VentingExplodedFlyoutSection/,
    "showcase between scroll assembly and exploded flyout poster",
  );
  assert.doesNotMatch(page, /VentingExplorerSection/, "SL-92 removed Three.js explorer section");

  const showcase = readSrc("src/components/VentingInstalledShowcase.tsx");
  assertImageUsesExportedId(showcase, "VENTING_PHOTOREAL_INSTALLED_ID", "VentingInstalledShowcase");
  assert.match(showcase, /VENTING_PHOTOREAL_INSTALLED_ALT/, "showcase uses spec alt text");
  assert.doesNotMatch(showcase, /cedar-shake roof/i, "showcase copy must match composition-shingle render");

  const poster = readSrc("src/components/VentingExplodedPoster.tsx");
  assertImageUsesExportedId(poster, "VENTING_EXPLODED_FLYOUTS_ID", "VentingExplodedPoster");
  assert.match(poster, /VENTING_EXPLODED_FLYOUTS_ALT/, "poster uses spec alt text");

  const flyout = readSrc("src/components/VentingExplodedFlyoutSection.tsx");
  assert.match(flyout, /VentingExplodedPoster/, "flyout section surfaces the static exploded poster");
  assert.doesNotMatch(flyout, /vent-explorer-poster--noscript-fallback/, "poster is primary visual (SL-97), not no-js-only");
}

function runMutationGuards(): void {
  const rendersLib = readSrc("src/lib/sl-90-venting-renders.ts");
  const wrongIds = rendersLib.replace(EXPECTED_PHOTOREAL_ID, "seasonally-living/wrong/photoreal");
  assertMutationFails(
    () => assertRendersModuleIds(wrongIds),
    "MUTATION wrong photoreal id in source module",
  );

  const showcase = readSrc("src/components/VentingInstalledShowcase.tsx");
  const urlSrc = showcase.replace(
    "src={VENTING_PHOTOREAL_INSTALLED_ID}",
    'src="https://res.cloudinary.com/tolowa-studio/image/upload/seasonally-living/venting/photoreal-installed"',
  );
  assertMutationFails(
    () => assertImageUsesExportedId(urlSrc, "VENTING_PHOTOREAL_INSTALLED_ID", "VentingInstalledShowcase"),
    "MUTATION full URL in showcase src",
  );

  const page = readSrc("src/app/venting/page.tsx");
  const noFlyout = page.replace("<VentingExplodedFlyoutSection />\n", "");
  assertMutationFails(
    () => assert.match(noFlyout, /VentingExplodedFlyoutSection/, "flyout on page"),
    "MUTATION remove flyout section from page",
  );
}

runSl90Contract();
runMutationGuards();

console.log("check-sl-90-venting: ok");