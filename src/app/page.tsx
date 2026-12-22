import Image from "next/image";
import Link from "next/link";
import { MarketingImage } from "@/components/marketing-image";
import {
  exploreCardByHref,
  homeAtmosphere,
  homeHeroSide,
} from "@/lib/imagery";
import { primaryNav } from "@/lib/nav";
import { LEGACY_SITE_URL, site } from "@/lib/site";

const highlights = [
  {
    title: "Showroom-first",
    body: "See models in person, compare finishes, and get sizing right before you buy.",
  },
  {
    title: "Outdoor living",
    body: "Hot tubs, spas, and backyard pieces chosen for Pacific Northwest seasons.",
  },
  {
    title: "Straight answers",
    body: "We help you pick what fits your space and budget — without runaround.",
  },
];

function exploreSpanClass(i: number) {
  if (i === 0) return "lg:col-span-7";
  if (i === 1) return "lg:col-span-5";
  if (i === 2) return "lg:col-span-5";
  if (i === 3) return "lg:col-span-7";
  return "lg:col-span-12 lg:max-w-full";
}

export default function Home() {
  return (
    <>
      {/* Cinematic hero — full viewport */}
      <section className="relative flex h-[min(100svh,900px)] w-full items-end overflow-hidden pb-20 sm:pb-28">
        <div className="absolute inset-0">
          <Image
            src={homeHeroSide.src}
            alt={homeHeroSide.alt}
            fill
            priority
            className="object-cover object-[center_35%]"
            sizes="100vw"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#131313] via-[#131313]/55 to-[#131313]/10"
            aria-hidden="true"
          />
        </div>

        <div className="relative z-10 w-full px-[5vw] sl-animate-hero">
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-orange-500">
            {site.region}
          </p>
          <h1 className="font-['Noto_Serif'] max-w-[14ch] text-[clamp(2.75rem,7vw,6.5rem)] font-normal leading-[1.06] tracking-[-0.02em] text-white">
            The Art of the Evening.
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-stone-400">
            Precision craftsmanship meets the Pacific Northwest. {site.description}
          </p>
          <div className="mt-10 flex flex-wrap items-center gap-4">
            <Link
              href="/book"
              className="sl-btn-primary inline-flex h-12 items-center justify-center px-8 text-sm font-semibold uppercase tracking-wider"
            >
              Visit Our Showroom
            </Link>
            <a
              href={LEGACY_SITE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="sl-btn-secondary inline-flex h-12 items-center justify-center px-8 text-sm font-medium"
            >
              Explore the Collection
            </a>
          </div>
        </div>
      </section>

      {/* Collection grid */}
      <section className="py-24 px-[5vw]">
        <div className="mx-auto max-w-screen-xl">
          <div className="mb-14">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-orange-500">
              The Collection
            </p>
            <h2 className="font-['Noto_Serif'] text-[clamp(2rem,5vw,3.5rem)] font-normal leading-tight text-[var(--sl-ink)]">
              Curated for the Elements.
            </h2>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-12">
            {primaryNav.map((item, i) => {
              const shot = exploreCardByHref[item.href];
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`group relative flex flex-col overflow-hidden border border-white/5 bg-[#1c1b1b] transition-all duration-500 hover:-translate-y-0.5 hover:border-orange-600/30 hover:shadow-[0_20px_60px_-20px_rgba(255,87,26,0.2)] motion-reduce:transform-none motion-reduce:transition-colors ${exploreSpanClass(i)}`}
                >
                  {shot ? (
                    <div className="relative overflow-hidden">
                      <MarketingImage
                        src={shot.src}
                        alt={shot.alt}
                        aspect="cardFeature"
                        className="[&_img]:transition-[transform,filter] [&_img]:duration-700 motion-reduce:[&_img]:transition-none group-hover:[&_img]:scale-[1.04] group-hover:[&_img]:brightness-90 motion-reduce:group-hover:[&_img]:scale-100"
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 700px"
                        imageClassName="object-cover object-center brightness-75"
                      />
                    </div>
                  ) : null}
                  <div className="flex flex-1 flex-col p-6 pt-5">
                    <span className="font-['Noto_Serif'] text-lg font-normal tracking-tight text-[var(--sl-ink)] transition-colors group-hover:text-orange-400">
                      {item.label}
                    </span>
                    <span className="mt-2 text-xs uppercase tracking-widest text-stone-600 transition-colors group-hover:text-orange-600">
                      Explore →
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Atmosphere band */}
      <section className="border-y border-white/5">
        <div className="sl-fullbleed">
          <div className="relative">
            <MarketingImage
              src={homeAtmosphere.src}
              alt={homeAtmosphere.alt}
              aspect="coverBand"
              sizes="100vw"
              imageClassName="object-cover object-[center_30%] brightness-40"
            />
            <div
              className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#131313]/85 via-transparent to-[#131313]/30"
              aria-hidden="true"
            />
          </div>
        </div>
        <div className="px-[5vw] py-10 sm:py-14">
          <p className="max-w-2xl font-['Noto_Serif'] text-lg italic leading-relaxed text-stone-400 sm:text-xl">
            Built for long summers and real winters — we help you choose outdoor
            pieces that feel right for North Central Washington.
          </p>
        </div>
      </section>

      {/* Why us */}
      <section className="px-[5vw] py-24">
        <div className="mx-auto max-w-screen-xl">
          <h2 className="font-['Noto_Serif'] mb-12 text-[clamp(1.75rem,4vw,2.75rem)] font-normal text-[var(--sl-ink)]">
            Why visit us first
          </h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {highlights.map((item) => (
              <div
                key={item.title}
                className="border border-white/5 bg-[#1c1b1b] p-8"
              >
                <h3 className="font-['Noto_Serif'] text-xl font-normal text-[var(--sl-ink)]">
                  {item.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-stone-400">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA bar */}
      <section className="border-t border-orange-600/20 bg-stone-950">
        <div className="mx-auto flex max-w-screen-xl flex-col items-start justify-between gap-8 px-[5vw] py-16 md:flex-row md:items-center">
          <div>
            <h2 className="font-['Noto_Serif'] text-2xl font-normal text-white sm:text-3xl">
              Ready to pick a time?
            </h2>
            <p className="mt-2 max-w-xl text-stone-400">
              Call or email the shop — online scheduling is on the way.
            </p>
          </div>
          <Link
            href="/book"
            className="sl-btn-primary inline-flex h-12 shrink-0 items-center justify-center px-8 text-sm font-semibold uppercase tracking-wider"
          >
            Contact &amp; visit
          </Link>
        </div>
      </section>
    </>
  );
}
