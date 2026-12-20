import { getImageProps } from "next/image";
import type { HeroArt } from "@/content/heroes";
import { CLOUDINARY_BASE } from "@/lib/cloudinary";
import { heroSrc, isLocalHero, pickHero } from "@/lib/hero-src";
import HeroVideo from "./HeroVideo";

// Same URLs as src/lib/cloudinary-loader.ts, which is a client module and so can't run inside getImageProps here.
const loader = ({ src, width, quality }: { src: string; width: number; quality?: number }) =>
  /^https?:\/\//.test(src) ? src : isLocalHero(src) ? heroSrc(src, width) : `${CLOUDINARY_BASE}/f_auto,${quality ? `q_${quality}` : "q_auto"},c_limit,w_${width}/${src.replace(/^\//, "")}`;

/**
 * Cinematic page hero (TS-5055): a full-bleed photograph from edge to edge under a transparent header, with the
 * type set low on a soft scrim so it reads on any frame. Phones get their own 9:16 crop through <picture>, so the
 * subject survives the narrow screen instead of being cut out of a 16:9 frame.
 *
 * `art` (src/content/heroes.ts) wins over the page's own image; pages without art fall back to `image`.
 * Art with a `video` (SL-134) also gets a silent loop laid over the still in the browser; the still is always
 * rendered first and stays what no-JS, reduced-motion and Save-Data visitors see.
 */
export default function PageHero({
  kicker,
  title,
  lead,
  image,
  alt,
  art,
  children,
  position = "center",
  size = "full",
  footer,
  id,
}: {
  kicker: string;
  title: React.ReactNode;
  lead?: string;
  image?: string;
  alt?: string;
  art?: HeroArt;
  children?: React.ReactNode;
  position?: string;
  /** full: the whole first screen. tall: about two thirds, for pages whose task sits right below (Visit). */
  size?: "full" | "tall";
  /** Optional band along the bottom edge (the homepage's hours, phone and founding year). */
  footer?: React.ReactNode;
  id?: string;
  /** Kept for older call sites; the cinematic hero no longer shows a caption chip. */
  caption?: string;
}) {
  const { wide, phone: phoneSrc, label, objectPosition } = pickHero(art, image, alt, position);
  const common = { alt: label, fill: true, priority: true, quality: 82, loader } as const;
  const desk = wide ? getImageProps({ ...common, src: wide, sizes: "100vw" }).props : null;
  const phone = phoneSrc ? getImageProps({ ...common, src: phoneSrc, sizes: "100vw" }).props : null;

  return (
    <section className={`cine-hero cine-${size}`} aria-labelledby={id}>
      <div className="cine-media">
        {desk && (
          <picture>
            {phone && <source media="(max-width: 760px)" srcSet={phone.srcSet} sizes="100vw" />}
            {/* eslint-disable-next-line jsx-a11y/alt-text -- alt comes from getImageProps */}
            <img
              {...desk}
              className="cine-img"
              style={{ ...desk.style, objectFit: "cover", objectPosition, ["--pos-phone" as string]: art?.phonePosition ?? "center" }}
            />
          </picture>
        )}
        {desk && art?.video && <HeroVideo video={art.video} position={objectPosition} phonePosition={art.phonePosition} />}
      </div>
      <div className="cine-scrim" aria-hidden="true" />
      <div className="cine-body wrap">
        <span className="kicker cine-kicker">{kicker}</span>
        <h1 id={id}>{title}</h1>
        {lead && <p className="cine-lead">{lead}</p>}
        {children && <div className="cine-actions">{children}</div>}
      </div>
      {footer && <div className="cine-foot">{footer}</div>}
    </section>
  );
}
