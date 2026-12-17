"use client";

import { useEffect, useRef, useState } from "react";
import { HERO_PHONE_QUERY, heroVideoSources, shouldLoadHeroVideo, type HeroVideo as HeroVideoPath } from "@/lib/hero-video";

type Conn = { saveData?: boolean };

/**
 * Living hero loop (SL-134). Renders nothing on the server, so no-JS visitors, crawlers and the LCP measurement see
 * only the still <img> under it. In the browser it waits for the page's load event, then adds a muted looping
 * <video> that fades in over the still once it is actually playing, and pauses whenever the hero is off-screen.
 * prefers-reduced-motion and Save-Data never load it.
 */
export default function HeroVideo({ video, position, phonePosition }: { video: HeroVideoPath; position?: string; phonePosition?: string }) {
  const [sources, setSources] = useState<{ src: string; type: string }[] | null>(null);
  const [playing, setPlaying] = useState(false);
  const ref = useRef<HTMLVideoElement>(null);

  // Decide after load, so the video never competes with the still for bandwidth or the LCP slot.
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const saveData = Boolean((navigator as Navigator & { connection?: Conn }).connection?.saveData);
    if (!shouldLoadHeroVideo({ reducedMotion: reduce.matches, saveData })) return;
    const start = () => setSources(heroVideoSources(video, window.matchMedia(HERO_PHONE_QUERY).matches));
    let t: ReturnType<typeof setTimeout> | undefined;
    const onLoad = () => { t = setTimeout(start, 0); };
    if (document.readyState === "complete") onLoad();
    else window.addEventListener("load", onLoad, { once: true });
    // Turning reduced motion on mid-visit drops the loop and leaves the still.
    const onChange = () => { if (reduce.matches) { setSources(null); setPlaying(false); } };
    reduce.addEventListener("change", onChange);
    return () => {
      window.removeEventListener("load", onLoad);
      if (t) clearTimeout(t);
      reduce.removeEventListener("change", onChange);
    };
  }, [video]);

  // Play only while the hero is on screen.
  useEffect(() => {
    const el = ref.current;
    if (!el || !sources) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) el.play().catch(() => {});
      else el.pause();
    }, { threshold: 0.05 });
    io.observe(el);
    return () => { io.disconnect(); el.pause(); };
  }, [sources]);

  if (!sources) return null;
  return (
    <video
      ref={ref}
      className={`cine-video${playing ? " is-playing" : ""}`}
      style={{ objectPosition: position ?? "center", ["--pos-phone" as string]: phonePosition ?? "center" }}
      muted
      loop
      playsInline
      preload="auto"
      disablePictureInPicture
      aria-hidden="true"
      tabIndex={-1}
      onPlaying={() => setPlaying(true)}
    >
      {sources.map((s) => <source key={s.src} src={s.src} type={s.type} />)}
    </video>
  );
}
