// Living heroes (SL-134): a short silent loop laid over the still hero. Kept free of "use client" so the
// check script and the server can read the same rules as the client component (src/components/HeroVideo.tsx).
//
// The still stays the LCP element and the no-JS / SEO fallback: the video is only added in the browser, after
// the page has loaded, and only when the visitor has not asked for less motion or less data.

/** Base path of a loop's files in public/hero/video/, e.g. "/hero/video/hot-tub-steam". */
export type HeroVideo = string;

/** Files written by scripts/hero-videos.sh for each loop: a 16:9 desktop cut and a 9:16 phone crop, WebM + MP4. */
export const HERO_VIDEO_FILES = ["-1280.webm", "-1280.mp4", "-phone.webm", "-phone.mp4"] as const;

/** Bytes a visitor may download for one loop (one format is fetched, never both). */
export const HERO_VIDEO_BUDGET = { desktop: 1.2 * 1024 * 1024, phone: 500 * 1024 } as const;

/** Same breakpoint as the phone still in PageHero's <source media>. */
export const HERO_PHONE_QUERY = "(max-width: 760px)";

/** Never load the loop for reduced motion or Save-Data: those visitors get exactly the still. */
export function shouldLoadHeroVideo(env: { reducedMotion: boolean; saveData: boolean }): boolean {
  return !env.reducedMotion && !env.saveData;
}

/** <source> list for a loop, WebM first (smaller), MP4 for Safari. */
export function heroVideoSources(video: HeroVideo, phone: boolean): { src: string; type: string }[] {
  const cut = phone ? "-phone" : "-1280";
  return [
    { src: `${video}${cut}.webm`, type: "video/webm" },
    { src: `${video}${cut}.mp4`, type: "video/mp4" },
  ];
}
