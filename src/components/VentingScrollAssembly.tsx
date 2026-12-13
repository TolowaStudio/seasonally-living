"use client";

import { useEffect, useRef, useState } from "react";
import type { VentingPart, VentingPartId } from "@/content/venting-parts";
import { SCROLL_ASSEMBLY_PARTS, VENTING_PARTS_BY_ORDER } from "@/content/venting-parts";
import { VentingPartSvg } from "./VentingPartSvg";

function PartCard({ part }: { part: VentingPart }) {
  return (
    <article className="vent-assembly-step card" style={{ padding: 28 }}>
      <span className="eyebrow">Part {String(part.stackOrder).padStart(2, "0")}</span>
      <h3 className="h-md" style={{ marginTop: 10, fontSize: 22 }}>
        {part.officialName}
      </h3>
      <p className="body-muted" style={{ marginTop: 10 }}>
        <strong style={{ color: "var(--ink)", fontWeight: 600 }}>Job:</strong> {part.job}
      </p>
      <p className="body-muted" style={{ marginTop: 8 }}>
        <strong style={{ color: "var(--clay)", fontWeight: 600 }}>What goes wrong:</strong> {part.failureMode}
      </p>
      <p className="small body-muted" style={{ marginTop: 10 }}>
        {part.teachingLine}
      </p>
      <div className="vent-assembly-step-svg" aria-hidden>
        <VentingPartSvg id={part.id} active />
      </div>
    </article>
  );
}

function StackPoster({ parts }: { parts: VentingPart[] }) {
  return (
    <div className="vent-assembly-poster" aria-labelledby="vent-poster-h">
      <p id="vent-poster-h" className="eyebrow" style={{ marginTop: 36 }}>
        Exploded lineup — through-the-ceiling route
      </p>
      <ul className="vent-assembly-poster-list">
        {parts.map((p) => (
          <li key={p.id}>
            <VentingPartSvg id={p.id} />
            <span className="small">{p.officialName}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function StackVisual({
  parts,
  activeId,
  onSelectPart,
}: {
  parts: VentingPart[];
  activeId: string;
  onSelectPart: (id: VentingPartId, index: number) => void;
}) {
  const activeIndex = parts.findIndex((p) => p.id === activeId);
  return (
    <div className="vent-assembly-visual">
      {parts.map((p, i) => {
        const show = i <= activeIndex;
        const orderLabel = String(p.stackOrder).padStart(2, "0");
        return (
          <button
            key={p.id}
            type="button"
            className={`vent-assembly-layer${show ? " is-on" : ""}`}
            aria-current={p.id === activeId ? "true" : undefined}
            aria-label={`Part ${orderLabel}: ${p.officialName}, show this part's card`}
            onClick={() => onSelectPart(p.id, i)}
          >
            <span className="vent-assembly-layer-glyph" aria-hidden>
              <VentingPartSvg id={p.id} active={p.id === activeId} />
            </span>
          </button>
        );
      })}
    </div>
  );
}

export default function VentingScrollAssembly() {
  const scrollParts = SCROLL_ASSEMBLY_PARTS;
  const [activeId, setActiveId] = useState<VentingPartId>(scrollParts[0]?.id ?? "appliance-adapter");
  const [motionOk, setMotionOk] = useState(false);
  const stepRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setMotionOk(!mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!motionOk) return;
    const steps = stepRefs.current.filter(Boolean) as HTMLDivElement[];
    if (!steps.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        const top = visible[0]?.target as HTMLElement | undefined;
        const id = top?.dataset.part as VentingPartId | undefined;
        if (id) setActiveId(id);
      },
      { rootMargin: "-35% 0px -45% 0px", threshold: [0.15, 0.4, 0.65] },
    );
    for (const el of steps) observer.observe(el);
    return () => observer.disconnect();
  }, [motionOk]);

  const selectPart = (id: VentingPartId, index: number) => {
    setActiveId(id);
    const step = stepRefs.current[index];
    if (step) {
      step.scrollIntoView({ behavior: motionOk ? "smooth" : "auto", block: "center" });
    }
  };

  const staticParts = VENTING_PARTS_BY_ORDER;

  return (
    <section className="section vent-assembly" id="assembly" style={{ scrollMarginTop: "var(--nav-h)" }}>
      <div className="wrap">
        <span className="kicker">The parts</span>
        <h2 className="h-lg" style={{ marginTop: 14, maxWidth: "22ch" }}>
          Built piece by piece — listed order.
        </h2>
        <p className="body-muted" style={{ marginTop: 12, maxWidth: "52ch" }}>
          Scroll the through-the-ceiling Class A stack the way we teach at the counter. Official DuraVent names, in the order they stack.{" "}
          <a href="#explorer" style={{ textDecoration: "underline", textUnderlineOffset: 4 }}>
            See the labeled exploded diagram
          </a>{" "}
          below for all twelve parts in listed order.
        </p>

        <StackPoster parts={scrollParts} />

        <details className="vent-assembly-static-fallback">
          <summary className="btn btn-ghost" style={{ marginTop: 28 }}>
            View all {staticParts.length} parts stacked (no scroll)
          </summary>
          <ol className="vent-assembly-ol" style={{ marginTop: 20 }}>
            {staticParts.map((part) => (
              <li key={part.id}>
                <strong>{part.officialName}</strong>
                <span className="body-muted"> — {part.job}</span>
              </li>
            ))}
          </ol>
        </details>

        <div className={`vent-assembly-body${motionOk ? " motion-on" : ""}`}>
          {motionOk && (
            <aside className="vent-assembly-sticky">
              <StackVisual parts={scrollParts} activeId={activeId} onSelectPart={selectPart} />
            </aside>
          )}
          <div className="vent-assembly-steps">
            {scrollParts.map((part, i) => (
              <div
                key={part.id}
                data-part={part.id}
                style={{ scrollMarginTop: "var(--nav-h)" }}
                ref={(el) => {
                  stepRefs.current[i] = el;
                }}
              >
                <PartCard part={part} />
              </div>
            ))}
          </div>
        </div>

      </div>
    </section>
  );
}