"use client";

import Image from "next/image";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { VentingPartId } from "@/content/venting-parts";
import VentingExplorerTeachingCard from "@/components/VentingExplorerTeachingCard";
import {
  LAYERED_EXPLORER_DISPLAY_WIDTH,
  LAYERED_EXPLORER_PARTS,
  VENTING_LAYERED_BASE_PLATE_ID,
  VENTING_LAYERED_CANVAS,
  VENTING_LAYERED_INSTALLED_CROSSFADE,
  VENTING_LAYERED_INSTALLED_ID,
  VENTING_LAYERED_LABELS_FADE,
  labelAnchorAtExplode,
  officialNameForLayeredPart,
  partAtExplode,
  rampIn,
} from "@/lib/sl-93-layered-explorer";
import { VENTING_PHOTOREAL_INSTALLED_ALT } from "@/lib/sl-90-venting-renders";

const [CANVAS_W, CANVAS_H] = VENTING_LAYERED_CANVAS;

function pctX(px: number): string {
  return `${(px / CANVAS_W) * 100}%`;
}

function pctY(px: number): string {
  return `${(px / CANVAS_H) * 100}%`;
}

function pctW(px: number): string {
  return `${(px / CANVAS_W) * 100}%`;
}

function pctH(px: number): string {
  return `${(px / CANVAS_H) * 100}%`;
}

export default function VentingLayeredExplorer() {
  const [explode, setExplode] = useState(0);
  const [selectedId, setSelectedId] = useState<VentingPartId>("appliance-adapter");
  const [labelsOn, setLabelsOn] = useState(true);
  const [motionOk, setMotionOk] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const visualLabelId = useId();

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setMotionOk(!mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const installedOpacity = 1 - rampIn(explode, VENTING_LAYERED_INSTALLED_CROSSFADE);
  const partStackOpacity = rampIn(explode, VENTING_LAYERED_INSTALLED_CROSSFADE);
  const labelsOpacity = labelsOn ? rampIn(explode, VENTING_LAYERED_LABELS_FADE) : 0;

  const selectPart = useCallback(
    (id: VentingPartId) => {
      setSelectedId(id);
      const card = cardRef.current;
      if (card) {
        card.scrollIntoView({ behavior: motionOk ? "smooth" : "auto", block: "nearest" });
      }
    },
    [motionOk],
  );

  return (
    <div className="vent-layered-explorer">
      <div
        className={`vent-explorer-canvas vent-layered-explorer-canvas${motionOk ? " motion-on" : ""}`}
        aria-labelledby={visualLabelId}
      >
        <p id={visualLabelId} className="sr-only">
          Photoreal Class A chimney on a roof — use the explode control to separate the twelve listed parts along the
          stack.
        </p>
        <div className="vent-layered-stage" style={{ aspectRatio: `${CANVAS_W} / ${CANVAS_H}` }}>
          <Image
            src={VENTING_LAYERED_BASE_PLATE_ID}
            alt=""
            fill
            sizes={`(max-width: 900px) 100vw, min(${LAYERED_EXPLORER_DISPLAY_WIDTH}px, 92vw)`}
            className="vent-layered-base-img"
            priority
          />
          {LAYERED_EXPLORER_PARTS.map((geom) => {
            const pos = partAtExplode(geom, explode);
            const partId = geom.id as VentingPartId;
            const name = officialNameForLayeredPart(partId);
            const orderLabel = String(geom.stackOrder).padStart(2, "0");
            const active = partId === selectedId;
            return (
              <button
                key={geom.id}
                type="button"
                className={`vent-layered-part${active ? " is-active" : ""}`}
                style={{
                  left: pctX(pos.x),
                  top: pctY(pos.y),
                  width: pctW(geom.cropSize[0]),
                  height: pctH(geom.cropSize[1]),
                  opacity: partStackOpacity,
                  zIndex: 10 + geom.stackOrder,
                }}
                aria-pressed={active}
                aria-label={`Part ${orderLabel}: ${name}, show this part's card`}
                onClick={() => selectPart(partId)}
              >
                <Image
                  src={geom.cloudinaryId}
                  alt=""
                  width={geom.cropSize[0]}
                  height={geom.cropSize[1]}
                  sizes="20vw"
                  className="vent-layered-part-img"
                  draggable={false}
                />
              </button>
            );
          })}
          <div className="vent-layered-installed" style={{ opacity: installedOpacity, zIndex: 5 }}>
            <Image
              src={VENTING_LAYERED_INSTALLED_ID}
              alt={installedOpacity > 0.05 ? VENTING_PHOTOREAL_INSTALLED_ALT : ""}
              fill
              sizes={`(max-width: 900px) 100vw, min(${LAYERED_EXPLORER_DISPLAY_WIDTH}px, 92vw)`}
              className="vent-layered-installed-img"
              priority
            />
          </div>
          <svg
            className="vent-layered-labels"
            viewBox={`0 0 ${CANVAS_W} ${CANVAS_H}`}
            aria-hidden={labelsOpacity < 0.05}
            style={{ opacity: labelsOpacity, pointerEvents: labelsOpacity > 0.05 ? "auto" : "none" }}
          >
            {LAYERED_EXPLORER_PARTS.map((geom) => {
              const partId = geom.id as VentingPartId;
              const name = officialNameForLayeredPart(partId);
              const anchor = labelAnchorAtExplode(geom, explode);
              const pos = partAtExplode(geom, explode);
              const cx = pos.x + geom.cropSize[0] / 2;
              const cy = pos.y + geom.cropSize[1] / 2;
              const side = geom.labelSide;
              const textX = side === "left" ? anchor[0] - 14 : anchor[0] + 14;
              const textAnchor = side === "left" ? "end" : "start";
              return (
                <g key={`label-${geom.id}`} className="vent-layered-label">
                  <polyline
                    points={`${cx},${cy} ${anchor[0]},${anchor[1]} ${textX},${anchor[1]}`}
                    fill="none"
                    className="vent-layered-label-line"
                  />
                  <text
                    x={textX}
                    y={anchor[1]}
                    textAnchor={textAnchor}
                    dominantBaseline="middle"
                    className="vent-layered-label-text"
                  >
                    {name}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      <label className="vent-explorer-explode" htmlFor="vent-explode-range">
        <span className="h-md" style={{ fontSize: 18 }}>
          Explode
        </span>
        <input
          id="vent-explode-range"
          type="range"
          min={0}
          max={100}
          value={Math.round(explode * 100)}
          onChange={(e) => setExplode(Number(e.target.value) / 100)}
          className="vent-explorer-slider"
        />
      </label>

      <div className="vent-layered-labels-toggle">
        <input
          id="vent-layered-labels-on"
          type="checkbox"
          checked={labelsOn}
          onChange={(e) => setLabelsOn(e.target.checked)}
        />
        <label htmlFor="vent-layered-labels-on" className="small">
          {labelsOn ? "Labels on" : "Labels off"}
        </label>
      </div>

      <div ref={cardRef}>
        <VentingExplorerTeachingCard partId={selectedId} id="vent-explorer-teaching-card" />
      </div>

      <p className="small body-muted vent-explorer-hint">
        Drag the explode slider · Tap a part or its label line · Teaching card matches the scroll assembly above
      </p>
    </div>
  );
}