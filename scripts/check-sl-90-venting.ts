// SL-90: Cloudinary venting renders + explorer rendered-look upgrade.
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

function stripLineComments(src: string): string {
  return src.replace(/\/\/.*$/gm, "");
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

function extractBranchBody(visualBlock: string, marker: string, label: string): string {
  const start = visualBlock.indexOf(marker);
  assert.ok(start >= 0, `${label}: ${marker} present in ExplorerVisual`);
  const braceStart = visualBlock.indexOf("{", start + marker.length);
  assert.ok(braceStart >= 0, `${label}: branch opening brace`);
  let depth = 0;
  for (let i = braceStart; i < visualBlock.length; i++) {
    if (visualBlock[i] === "{") depth++;
    else if (visualBlock[i] === "}") {
      depth--;
      if (depth === 0) return visualBlock.slice(start, i + 1);
    }
  }
  throw new Error(`unclosed ${label} branch`);
}

function extractWebglProbedBranch(visualBlock: string): string {
  return extractBranchBody(visualBlock, "if (!webglProbed)", "webglProbed loading");
}

function extractNoWebglBranch(visualBlock: string): string {
  const marker = "if (!canWebgl)";
  return extractBranchBody(visualBlock, marker, "no-WebGL");
}

function assertWebglProbedLoadingBranch(probedBranch: string): void {
  assert.match(probedBranch, /<VentingExplodedPoster/, "loading branch renders exploded poster");
  assert.match(
    probedBranch,
    /vent-explorer-poster--fallback/,
    "loading/SSR poster uses fallback class (visible below 900px; inline is hidden in CSS)",
  );
  assert.doesNotMatch(
    probedBranch,
    /vent-explorer-poster--inline/,
    "loading branch must not use inline poster class hidden on phones",
  );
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

function assertNoWebglFallbackBranch(noWebglBranch: string): void {
  assert.match(noWebglBranch, /<VentingExplodedPoster/, "fallback branch renders poster component");
  assert.match(noWebglBranch, /vent-explorer-poster--fallback/, "fallback class on poster in no-WebGL branch");
  assert.doesNotMatch(
    noWebglBranch,
    /<div\s*\/>/,
    "no-WebGL branch must not be an empty placeholder",
  );
}

function assertShadowMapEnabledCode(initBody: string): void {
  const code = stripLineComments(initBody);
  assert.match(code, /renderer\.shadowMap\.enabled\s*=\s*true/, "shadowMap.enabled assigned true in code");
  assert.doesNotMatch(
    code,
    /renderer\.shadowMap\.enabled\s*=\s*false/,
    "shadowMap must not be disabled in mount effect",
  );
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

function assertMutationFails(fn: () => void, label: string): void {
  try {
    fn();
    assert.fail(`mutation should fail: ${label}`);
  } catch (err) {
    assert.ok(err instanceof assert.AssertionError, `mutation ${label} threw`);
  }
}

function runSl90Contract(): void {
  const allSrc = srcTree();
  assert.doesNotMatch(allSrc, /venting-photoreal-installed\.png/, "must not reference local photoreal PNG");
  assert.doesNotMatch(allSrc, /venting-exploded-flyouts\.png/, "must not reference local flyouts PNG");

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
  const showcaseMounts = page.match(/<VentingInstalledShowcase\s*\/>/g) ?? [];
  assert.equal(showcaseMounts.length, 1, "exactly one photoreal showcase mount on /venting");
  assert.match(
    page,
    /VentingScrollAssembly[\s\S]*VentingInstalledShowcase[\s\S]*VentingExplorerSection/,
    "showcase between scroll and explorer",
  );

  const showcase = readSrc("src/components/VentingInstalledShowcase.tsx");
  assertImageUsesExportedId(showcase, "VENTING_PHOTOREAL_INSTALLED_ID", "VentingInstalledShowcase");
  assert.match(showcase, /sizes=/, "showcase Image uses responsive sizes");
  assert.match(showcase, /VENTING_PHOTOREAL_INSTALLED_ALT/, "showcase uses spec alt text");
  assert.doesNotMatch(showcase, /cedar-shake roof/i, "showcase copy must match composition-shingle render");

  const poster = readSrc("src/components/VentingExplodedPoster.tsx");
  assertImageUsesExportedId(poster, "VENTING_EXPLODED_FLYOUTS_ID", "VentingExplodedPoster");
  assert.match(poster, /sizes=/, "poster Image uses responsive sizes");
  assert.match(poster, /VENTING_EXPLODED_FLYOUTS_ALT/, "poster uses spec alt text");

  const sectionSrc = readSrc("src/components/VentingExplorerSection.tsx");
  const visualBlock = extractExplorerVisualBlock(sectionSrc);
  assert.match(sectionSrc, /subscribeClientHydrated/, "client hydration before WebGL UI branches");
  assertWebglProbedLoadingBranch(extractWebglProbedBranch(visualBlock));
  assertNoWebglFallbackBranch(extractNoWebglBranch(visualBlock));
  assert.match(
    sectionSrc,
    /webglProbed && canWebgl \? \([\s\S]*id="vent-explode-range"/,
    "explode slider only when WebGL probed and available",
  );
  assert.doesNotMatch(visualBlock, /VentingExplorerTeachingCard/, "teaching card stays outside ExplorerVisual");
  assert.match(sectionSrc, /vent-explorer-parts/, "part picker mounted outside WebGL branches");
  assert.match(sectionSrc, /role=\{staticFallback \? "status" : undefined\}/, "unavailable hint exposes status role when WebGL off");
  assert.doesNotMatch(visualBlock, /return null/, "explorer section must not vanish when WebGL is off");

  const explorerSrc = readSrc("src/components/VentingChimneyExplorer.tsx");
  const initBody = extractExplorerInitBody(explorerSrc);
  assert.match(initBody, /ventingPartRenderMaterial\(id\)/, "per-part materials wired in explorer");
  assert.match(initBody, /RoomEnvironment/, "environment lighting for metal reflections");
  assertShadowMapEnabledCode(initBody);
  assert.match(initBody, /scene\.environment/, "IBL environment on scene");

  const materialFn = extractMaterialFn(readSrc("src/lib/venting-chimney-3d.ts"));
  assert.match(materialFn, /appliance-adapter/, "matte black appliance adapter material");
  assert.match(materialFn, /connector-pipe/, "matte black connector material");
  assert.match(materialFn, /flashing/, "weathered flashing material");
  assert.match(materialFn, /storm-collar/, "weathered storm collar material");
  assert.match(materialFn, /metalness/, "PBR metalness tuning present");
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

  const sectionSrc = readSrc("src/components/VentingExplorerSection.tsx");
  const visualBlock = extractExplorerVisualBlock(sectionSrc);
  const emptyFallback = visualBlock.replace(
    'return <VentingExplodedPoster className="vent-explorer-poster vent-explorer-poster--fallback" />;',
    'return <div />;\n    // VentingExplodedPoster vent-explorer-poster--fallback',
  );
  assertMutationFails(
    () => assertNoWebglFallbackBranch(extractNoWebglBranch(emptyFallback)),
    "MUTATION empty no-WebGL branch",
  );

  const noPosterWhileLoading = visualBlock.replace(
    /<VentingExplodedPoster className="vent-explorer-poster vent-explorer-poster--fallback" \/>\n/,
    "",
  );
  assertMutationFails(
    () => assertWebglProbedLoadingBranch(extractWebglProbedBranch(noPosterWhileLoading)),
    "MUTATION poster removed from webglProbed loading branch",
  );

  const explorerSrc = readSrc("src/components/VentingChimneyExplorer.tsx");
  const initBody = extractExplorerInitBody(explorerSrc);
  const shadowDisabled = initBody.replace(
    "renderer.shadowMap.enabled = true;",
    "renderer.shadowMap.enabled = false; // shadowMap.enabled = true",
  );
  assertMutationFails(() => assertShadowMapEnabledCode(shadowDisabled), "MUTATION shadowMap disabled with comment bait");
}

runSl90Contract();
runMutationGuards();

console.log("check-sl-90-venting: ok");