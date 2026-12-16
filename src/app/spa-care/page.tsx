import Link from "next/link";
import LinePage, { lineMetadata } from "@/components/LinePage";

// Content: Sanity document "page-spa-care" (fallback: src/content/pages.ts).
export const revalidate = 60;
export const generateMetadata = () => lineMetadata("/spa-care");

export default function Page() {
  return (
    <LinePage
      pageId="/spa-care"
      afterHero={
        <section className="section-sm">
          <div className="wrap">
            <Link href="/spa-care/cloudy-water" className="card hoverable" style={{ padding: 30, display: "block" }}>
              <span className="eyebrow">Water guide</span>
              <h2 className="h-md" style={{ marginTop: 10 }}>Cloudy hot tub water: diagnose it in the right order</h2>
              <p className="body-muted" style={{ marginTop: 10 }}>Test, sanitizer, balance, filter, drain. And a free water test at our counter.</p>
            </Link>
          </div>
        </section>
      }
    />
  );
}
