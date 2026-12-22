import Link from "next/link";
import { LEGACY_SITE_URL, site, hasContactChannels } from "@/lib/site";
import { primaryNav } from "@/lib/nav";
import { PhotoCredit } from "@/components/photo-credit";
import { ReachOut } from "@/components/reach-out";

export function SiteFooter() {
  const showContact = hasContactChannels();

  return (
    <footer className="mt-auto border-t border-orange-600/20 bg-stone-950">
      <div className="mx-auto max-w-screen-xl px-[5vw] py-16">
        <div className="grid gap-12 sm:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <p className="text-xl font-black uppercase tracking-tighter text-stone-100">
              {site.name}
            </p>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-stone-500">
              {site.description}
            </p>
          </div>
          <div>
            <span className="font-['Noto_Serif'] text-xs uppercase tracking-[0.12em] text-orange-600">
              Explore
            </span>
            <ul className="mt-4 flex flex-col gap-3">
              {primaryNav.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="font-['Noto_Serif'] text-sm uppercase tracking-widest text-stone-500 transition-colors hover:text-orange-500"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <span className="font-['Noto_Serif'] text-xs uppercase tracking-[0.12em] text-orange-600">
              Visit
            </span>
            <ul className="mt-4 flex flex-col gap-3">
              <li>
                <Link
                  href="/book"
                  className="font-['Noto_Serif'] text-sm uppercase tracking-widest text-stone-500 transition-colors hover:text-orange-500"
                >
                  Plan a visit
                </Link>
              </li>
              <li>
                <a
                  href={LEGACY_SITE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-['Noto_Serif'] text-sm uppercase tracking-widest text-stone-500 transition-colors hover:text-orange-500"
                >
                  Browse current site
                </a>
              </li>
              <li>
                <Link
                  href="/campaign/crm-reactivation"
                  className="text-xs text-stone-700 underline-offset-4 hover:text-stone-500 hover:underline"
                >
                  Campaign landing (staging)
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {showContact ? (
          <div className="mt-12 border border-white/5 bg-white/5 px-6 py-5 backdrop-blur-sm">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-stone-500">
              Reach us
            </p>
            <div className="mt-3">
              <ReachOut variant="footer" />
            </div>
          </div>
        ) : null}

        <div className="mt-12 flex flex-col gap-2 border-t border-white/5 pt-8 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
          <PhotoCredit />
          <p className="font-['Noto_Serif'] text-xs uppercase tracking-widest text-stone-600">
            © {new Date().getFullYear()} {site.name}. Serving {site.region}.
          </p>
        </div>
      </div>
    </footer>
  );
}
