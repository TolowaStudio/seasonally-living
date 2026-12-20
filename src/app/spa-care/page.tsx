import Link from "next/link";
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
  return (
    <LinePage
      pageId="/spa-care"
      afterHero={
        <>
          <ChemicalQA phoneDisplay={s.phoneDisplay} phoneTel={s.phoneTel} kb={kb} />
          <section className="section-sm">
            <div className="wrap">
              <Link href="/spa-care/cloudy-water" className="card hoverable" style={{ padding: 30, display: "block" }}>
                <span className="eyebrow">Water guide</span>
                <h2 className="h-md" style={{ marginTop: 10 }}>Cloudy hot tub water: diagnose it in the right order</h2>
                <p className="body-muted" style={{ marginTop: 10 }}>Test, sanitizer, balance, filter, drain. And a free water test at our counter.</p>
              </Link>
            </div>
          </section>
        </>
      }
    />
  );
}
