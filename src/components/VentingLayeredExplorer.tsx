"use client";

import Image from "next/image";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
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
  officialNameForLayeredPart,
  partAtExplode,
  rampIn,
} from "@/lib/sl-93-layered-explorer";
import {
  LAYERED_STAGE_FIT_MARGIN_PX,
  labelTextX,
  layeredCompositionBoundsAtExplode,
  layeredFitTransformForStage,
  layeredPlacedLabelsAtExplode,
  layeredStagePointToCanvas,
} from "@/lib/sl-94-layered-explorer-fit";
import {
  LAYERED_PART_HIT_OPACITY_THRESHOLD,
  layeredHitPartAtCanvasPoint,
} from "@/lib/sl-94-layered-hit";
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
  const [stageSize, setStageSize] = useState({ width: 0, height: 0 });
  const cardRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const visualLabelId = useId();

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setMotionOk(!mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      setStageSize({ width: rect.width, height: rect.height });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const installedOpacity = 1 - rampIn(explode, VENTING_LAYERED_INSTALLED_CROSSFADE);
  const partStackOpacity = rampIn(explode, VENTING_LAYERED_INSTALLED_CROSSFADE);
  const labelsOpacity = labelsOn ? rampIn(explode, VENTING_LAYERED_LABELS_FADE) : 0;
  const partsInteractive = partStackOpacity >= LAYERED_PART_HIT_OPACITY_THRESHOLD;

  const stageWidthForFit = stageSize.width > 0 ? stageSize.width : LAYERED_EXPLORER_DISPLAY_WIDTH;

  const fit = useMemo(() => {
    const bounds = layeredCompositionBoundsAtExplode(explode, stageWidthForFit);
    return layeredFitTransformForStage(bounds, stageSize.width, stageSize.height, LAYERED_STAGE_FIT_MARGIN_PX);
  }, [explode, stageSize.height, stageSize.width, stageWidthForFit]);

  const placedLabels = useMemo(
    () => layeredPlacedLabelsAtExplode(explode, stageWidthForFit),
    [explode, stageWidthForFit],
  );

  const fitStyle = useMemo(
    () => ({
      transform: `translate(${fit.translateX}px, ${fit.translateY}px) scale(${fit.scale})`,
    }),
    [fit.scale, fit.translateX, fit.translateY],
  );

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

  const pickPartAtStagePoint = useCallback(
    (stageX: number, stageY: number) => {
      const canvasPt = layeredStagePointToCanvas(
        { stageX, stageY },
        fit,
        stageSize.width,
        stageSize.height,
      );
      if (!canvasPt) return;
      const hit = layeredHitPartAtCanvasPoint(canvasPt.x, canvasPt.y, explode, partStackOpacity, {
        stageWidth: stageSize.width,
        stageHeight: stageSize.height,
        fitScale: fit.scale,
      });
      if (hit) selectPart(hit);
    },
    [explode, fit, partStackOpacity, selectPart, stageSize.height, stageSize.width],
  );

  const onStagePointerUp = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (!partsInteractive) return;
      if (event.button !== 0) return;
      const rect = stageRef.current?.getBoundingClientRect();
      if (!rect) return;
      pickPartAtStagePoint(event.clientX - rect.left, event.clientY - rect.top);
    },
    [partsInteractive, pickPartAtStagePoint],
  );

  const onPartKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLButtonElement>, partId: VentingPartId) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        selectPart(partId);
      }
    },
    [selectPart],
  );

  const onPartClick = useCallback(
    (event: React.MouseEvent<HTMLButtonElement>, partId: VentingPartId) => {
      event.stopPropagation();
      selectPart(partId);
    },
    [selectPart],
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
        <div
          ref={stageRef}
          className="vent-layered-stage"
          onPointerUp={onStagePointerUp}
          style={{ touchAction: partsInteractive ? "manipulation" : "auto" }}
        >
          <div className="vent-layered-stage-fit motion-fit" style={fitStyle}>
            <Image
              src={VENTING_LAYERED_BASE_PLATE_ID}
              alt=""
              fill
              sizes={`(max-width: 900px) 100vw, min(${LAYERED_EXPLORER_DISPLAY_WIDTH}px, 92vw)`}
              className="vent-layered-base-img"
              priority
            />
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
                  tabIndex={partsInteractive ? 0 : -1}
                  className={`vent-layered-part${active ? " is-active" : ""}`}
                  style={{
                    left: pctX(pos.x),
                    top: pctY(pos.y),
                    width: pctW(geom.cropSize[0]),
                    height: pctH(geom.cropSize[1]),
                    opacity: partStackOpacity,
                    zIndex: 10 + geom.stackOrder,
                    pointerEvents: partsInteractive ? "auto" : "none",
                  }}
                  aria-pressed={active}
                  aria-label={`Part ${orderLabel}: ${name}, show this part's card`}
                  aria-hidden={!partsInteractive}
                  onClick={(e) => onPartClick(e, partId)}
                  onKeyDown={(e) => onPartKeyDown(e, partId)}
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
            <svg
              className="vent-layered-labels"
              viewBox={`0 0 ${CANVAS_W} ${CANVAS_H}`}
              aria-hidden={labelsOpacity < 0.05}
              style={{
                opacity: labelsOpacity,
                pointerEvents: "none",
                zIndex: 40,
              }}
            >
              {placedLabels.map((placed) => {
                const { partId, side, anchor, chipX, chipY, layout, leaderFrom } = placed;
                const [cx, cy] = leaderFrom;
                const textX = labelTextX(side, chipX, layout.chipW);
                const textAnchor = side === "left" ? "end" : "start";
                const lineDy = layout.fontSize * 1.15;
                const textY =
                  layout.lines.length > 1
                    ? anchor[1] - lineDy / 2 + layout.fontSize * 0.1
                    : anchor[1];
                return (
                  <g key={`label-${partId}`} className="vent-layered-label">
                    <polyline
                      points={`${cx},${cy} ${anchor[0]},${anchor[1]} ${chipX + (side === "left" ? layout.chipW : 0)},${anchor[1]}`}
                      fill="none"
                      className="vent-layered-label-line"
                    />
                    <rect
                      x={chipX}
                      y={chipY}
                      width={layout.chipW}
                      height={layout.chipH}
                      rx={6}
                      className="vent-layered-label-chip"
                    />
                    <text
                      x={textX}
                      y={textY}
                      textAnchor={textAnchor}
                      dominantBaseline="middle"
                      className="vent-layered-label-text"
                      fontSize={layout.fontSize}
                    >
                      {layout.lines.map((line, i) => (
                        <tspan key={`${partId}-line-${i}`} x={textX} dy={i === 0 ? 0 : lineDy}>
                          {line}
                        </tspan>
                      ))}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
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