import Link from "next/link";
import { LEGACY_SITE_URL, site } from "@/lib/site";
import { primaryNav } from "@/lib/nav";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-white/5 bg-neutral-950/20 backdrop-blur-md">
      <div className="flex items-center justify-between px-[5vw] py-5">
        <div className="flex items-center gap-10">
          <Link
            href="/"
            className="text-xl font-black uppercase tracking-tighter text-white transition-opacity hover:opacity-80"
          >
            {site.name}
          </Link>
          <nav className="hidden items-center gap-8 md:flex">
            {primaryNav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="font-['Noto_Serif'] text-stone-400 transition-colors duration-300 hover:text-orange-400"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-5">
          <a
            href={LEGACY_SITE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden text-sm text-stone-500 transition-colors hover:text-stone-300 lg:block"
          >
            Current site
          </a>
          <Link
            href="/book"
            className="sl-btn-primary inline-flex h-10 items-center justify-center px-5 text-xs font-semibold uppercase tracking-wider"
          >
            Book a visit
          </Link>
        </div>
      </div>
    </header>
  );
}
