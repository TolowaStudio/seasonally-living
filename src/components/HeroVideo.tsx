"use client";

import { useEffect, useRef, useState } from "react";
import { HERO_PHONE_QUERY, heroVideoSources, shouldLoadHeroVideo, type HeroVideo as HeroVideoPath } from "@/lib/hero-video";

type Conn = EventTarget & { saveData?: boolean };
type Cut = "phone" | "desk";

/**
 * Living hero loop (SL-134). Renders nothing on the server, so no-JS visitors, crawlers and the LCP measurement see
 * only the still <img> under it. In the browser it waits for the page's load event, then adds a muted looping
 * <video> that fades in over the still once it is actually playing, and pauses whenever the hero is off-screen.
 *
 * Preferences are read again at the moment the loop would be added and on every change, so reduced motion or
 * Save-Data switched on at any point (even while the page is still loading) means no <video> and no request.
 * Crossing the phone breakpoint swaps to the matching cut, as the still above it does.
 */
export default function HeroVideo({ video, position, phonePosition }: { video: HeroVideoPath; position?: string; phonePosition?: string }) {
  const [cut, setCut] = useState<Cut | null>(null);
  const [playingCut, setPlayingCut] = useState<Cut | null>(null);
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const phone = window.matchMedia(HERO_PHONE_QUERY);
    const conn = (navigator as Navigator & { connection?: Conn }).connection;
    let loaded = document.readyState === "complete";
    let t: ReturnType<typeof setTimeout> | undefined;
    // Decide only after load, so the loop never competes with the still for bandwidth or the LCP slot.
    const pick = () => {
      const allowed = loaded && shouldLoadHeroVideo({ reducedMotion: reduce.matches, saveData: Boolean(conn?.saveData) });
      setCut(allowed ? (phone.matches ? "phone" : "desk") : null);
      // A loop that is removed and later re-added must fade in again, not appear before its first frame.
      if (!allowed) setPlayingCut(null);
    };
    const onLoad = () => { loaded = true; t = setTimeout(pick, 0); };
    if (loaded) onLoad();
    else window.addEventListener("load", onLoad, { once: true });
    reduce.addEventListener("change", pick);
    phone.addEventListener("change", pick);
    conn?.addEventListener?.("change", pick);
    return () => {
      window.removeEventListener("load", onLoad);
      if (t) clearTimeout(t);
      reduce.removeEventListener("change", pick);
      phone.removeEventListener("change", pick);
      conn?.removeEventListener?.("change", pick);
    };
  }, [video]);

  // Play only while the hero is on screen.
  useEffect(() => {
    const el = ref.current;
    if (!el || !cut) return;
    const io = new IntersectionObserver(([e]) => {
      // A rejected play() leaves the loop transparent, so the still simply stays in view.
      if (e.isIntersecting) el.play()?.catch?.(() => {});
      else el.pause();
    }, { threshold: 0.05 });
    io.observe(el);
    return () => { io.disconnect(); el.pause(); };
  }, [cut]);

  if (!cut) return null;
  return (
    <video
      // A new cut is a new element, so the browser loads its sources and the fade starts over.
      key={cut}
      ref={ref}
      className={`cine-video${playingCut === cut ? " is-playing" : ""}`}
      style={{ objectPosition: position ?? "center", ["--pos-phone" as string]: phonePosition ?? "center" }}
      muted
      loop
      playsInline
      preload="auto"
      disablePictureInPicture
      aria-hidden="true"
      tabIndex={-1}
      onPlaying={() => setPlayingCut(cut)}
    >
      {heroVideoSources(video, cut === "phone").map((s) => <source key={s.src} src={s.src} type={s.type} />)}
    </video>
  );
}
