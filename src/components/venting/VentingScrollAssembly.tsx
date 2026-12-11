"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { VentingPart } from "@/content/venting-parts";
import { VENTING_PARTS, VENTING_SCROLL_ASSEMBLY_IDS, VENTING_WALL_VARIANT_IDS } from "@/content/venting-parts";
import VentingPartSvg, { VentingPartLabel } from "./VentingPartSvg";

type Props = {
  steps: VentingPart[];
};

function subscribeReducedMotion(onChange: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

function reducedMotionSnapshot() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

const clientSnapshot = () => true;
const serverSnapshot = () => false;
const emptySubscribe = () => () => {};

function StaticStack({ steps }: Props) {
  const wallParts = VENTING_WALL_VARIANT_IDS.map((id) => VENTING_PARTS.find((p) => p.id === id)).filter(Boolean) as VentingPart[];
  const firestop = VENTING_PARTS.find((p) => p.id === "firestop-radiation-shield");
  return (
    <div className="venting-static-stack" data-testid="venting-static-stack">
      <p className="body-muted" style={{ marginBottom: 20 }}>
        Full Class A stack (through-the-ceiling route) with labeled parts:
      </p>
      <div className="venting-poster-line">
        {VENTING_SCROLL_ASSEMBLY_IDS.map((id) => {
          const part = steps.find((s) => s.id === id) ?? VENTING_PARTS.find((p) => p.id === id)!;
          return (
            <div key={id} className="venting-poster-cell">
              <VentingPartSvg partId={id} reveal={1} />
              <VentingPartLabel part={part} />
            </div>
          );
        })}
      </div>
      {firestop && (
        <div style={{ marginTop: 40 }}>
          <p className="kicker">At every floor penetration</p>
          <div className="venting-poster-line" style={{ marginTop: 16 }}>
            <div className="venting-poster-cell">
              <VentingPartSvg partId={firestop.id} reveal={1} />
              <VentingPartLabel part={firestop} />
            </div>
          </div>
        </div>
      )}
      <div style={{ marginTop: 40 }}>
        <p className="kicker">Through-the-wall route</p>
        <div className="venting-poster-line" style={{ marginTop: 16 }}>
          {wallParts.map((part) => (
            <div key={part.id} className="venting-poster-cell">
              <VentingPartSvg partId={part.id} reveal={1} />
              <VentingPartLabel part={part} />
              <p className="body-muted" style={{ fontSize: 14, marginTop: 6 }}>{part.teachingLine}</p>
            </div>
          ))}
        </div>
      </div>
      <ol className="venting-step-list" style={{ marginTop: 32 }}>
        {steps.map((part) => (
          <li key={part.id}>
            <p className="h-md" style={{ fontSize: 18 }}>{part.officialName}</p>
            <p className="body-muted" style={{ marginTop: 6 }}>{part.teachingLine}</p>
            <p className="body-muted" style={{ marginTop: 6, fontSize: 14 }}>
              <strong>What goes wrong:</strong> {part.failureMode}
            </p>
          </li>
        ))}
      </ol>
    </div>
  );
}

export default function VentingScrollAssembly({ steps }: Props) {
  const isClient = useSyncExternalStore(emptySubscribe, clientSnapshot, serverSnapshot);
  const reduceMotion = useSyncExternalStore(subscribeReducedMotion, reducedMotionSnapshot, () => true);
  const [activeIndex, setActiveIndex] = useState(0);
  const stepRefs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    if (!isClient || reduceMotion) return;
    if (!("IntersectionObserver" in window)) return;

    const observer = new IntersectionObserver(
      (entries) => {
        let best = -1;
        let bestRatio = 0;
        entries.forEach((entry) => {
          const idx = Number((entry.target as HTMLElement).dataset.stepIndex);
          if (entry.isIntersecting && entry.intersectionRatio >= bestRatio) {
            bestRatio = entry.intersectionRatio;
            best = idx;
          }
        });
        if (best >= 0) setActiveIndex(best);
      },
      { rootMargin: "-35% 0px -35% 0px", threshold: [0.15, 0.35, 0.55, 0.75] },
    );

    stepRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [isClient, reduceMotion, steps.length]);

  const canScrollAssemble =
    isClient && !reduceMotion && typeof window !== "undefined" && "IntersectionObserver" in window;

  if (!canScrollAssemble) {
    return <StaticStack steps={steps} />;
  }

  return (
    <div className="venting-assembly">
      <div className="venting-poster-line venting-poster-moment" aria-hidden>
        {VENTING_SCROLL_ASSEMBLY_IDS.map((id, i) => {
          const part = steps[i];
          const visible = i <= activeIndex;
          return (
            <div key={id} className={`venting-poster-cell${visible ? "" : " venting-poster-cell-inactive"}`}>
              <VentingPartSvg partId={id} reveal={visible ? 1 : 0.25} />
              <span className="eyebrow" style={{ fontSize: 11 }}>{part.officialName}</span>
            </div>
          );
        })}
      </div>

      <div className="venting-assembly-grid">
        <div className="venting-assembly-visual" aria-hidden>
          <div className="venting-stack-stage">
            {steps.map((part, i) => {
              const reveal = i <= activeIndex ? 1 : 0;
              return (
                <div
                  key={part.id}
                  className="venting-stack-layer"
                  style={{ zIndex: i + 1, bottom: `${i * 6}%` }}
                >
                  <VentingPartSvg partId={part.id} reveal={reveal} />
                </div>
              );
            })}
          </div>
        </div>

        <div className="venting-assembly-copy">
          {steps.map((part, i) => (
            <article
              key={part.id}
              ref={(el) => {
                stepRefs.current[i] = el;
              }}
              data-step-index={i}
              className={`venting-step${i === activeIndex ? " venting-step-active" : ""}`}
              id={`venting-part-${part.id}`}
              style={{ scrollMarginTop: "calc(var(--nav-h) + 24px)" }}
            >
              <span className="index">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="h-md" style={{ marginTop: 12, fontSize: 22 }}>{part.officialName}</h3>
              <p className="lead" style={{ marginTop: 10, fontSize: 18 }}>{part.teachingLine}</p>
              <p className="body-muted" style={{ marginTop: 12 }}>{part.job}</p>
              <p className="body-muted" style={{ marginTop: 10, fontSize: 14 }}>
                <strong>What goes wrong:</strong> {part.failureMode}
              </p>
            </article>
          ))}
        </div>
      </div>

    </div>
  );
}