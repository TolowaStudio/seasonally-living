import type { Metadata } from "next";
import ScoreForm from "@/components/ScoreForm";
import { getSettings } from "@/lib/sanity";
import { SITE_TITLE_SUFFIX, reviewUrlsOf } from "@/lib/seo";
import { parseScore } from "@/lib/post-purchase";

// Landing for the 1-10 links in the post-delivery email. Private, noindex, not in the sitemap.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { absolute: `How did we do? | ${SITE_TITLE_SUFFIX}` },
  robots: { index: false, follow: false },
  referrer: "no-referrer", // the URL holds the private score and order ref; never send it on to Google
};

export default async function ScorePage({ searchParams }: { searchParams: Promise<{ s?: string; r?: string }> }) {
  const [sp, s] = await Promise.all([searchParams, getSettings()]);
  return (
    <main style={{ paddingTop: "var(--nav-h)" }}>
      <section className="section-sm">
        <div className="wrap" style={{ maxWidth: 640 }}>
          <span className="kicker">Thank you</span>
          <h1 className="h-xl" style={{ marginTop: 18 }}>How did we do?</h1>
          <p className="lead" style={{ marginTop: 16 }}>This goes straight to Cam, not to a review site.</p>
          <div className="card" style={{ padding: "clamp(22px, 4vw, 36px)", marginTop: 28 }}>
            <ScoreForm initial={parseScore(sp.s)} reference={(sp.r ?? "").slice(0, 40)} reviewUrl={reviewUrlsOf(s).google} phoneDisplay={s.phoneDisplay} />
          </div>
        </div>
      </section>
    </main>
  );
}
