import LinePage, { lineMetadata } from "@/components/LinePage";
import ChemicalQA from "@/components/ChemicalQA";
import { CHEMICAL_KB } from "@/content/chemical-kb";
import { getSettings } from "@/lib/sanity";

// Content: Sanity document "page-spa-care" (fallback: src/content/pages.ts).
// SL-71: the water-care Q&A widget and knowledge base (src/content/chemical-kb.ts) sit right under the hero.
export const revalidate = 60;
export const generateMetadata = () => lineMetadata("/spa-care");

export default async function Page() {
  const s = await getSettings();
  const kb = CHEMICAL_KB.map(({ id, title, answer, points, source }) => ({ id, title, answer, points: points ?? [], source }));
  return <LinePage pageId="/spa-care" afterHero={<ChemicalQA phoneDisplay={s.phoneDisplay} phoneTel={s.phoneTel} kb={kb} />} />;
}
