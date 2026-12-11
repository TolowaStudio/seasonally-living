"use client";

import { useState } from "react";
import {
  VENTING_PARTS_BY_ORDER,
  type VentingPart,
  type VentingPartId,
} from "@/content/venting-parts";

function partById(id: VentingPartId): VentingPart {
  const p = VENTING_PARTS_BY_ORDER.find((x) => x.id === id);
  if (!p) throw new Error(`unknown part ${id}`);
  return p;
}

export function VentingExplorerTeachingCard({ partId }: { partId: VentingPartId }) {
  const part = partById(partId);
  return (
    <article className="card vent-explorer-card" aria-live="polite">
      <span className="eyebrow">Part {String(part.stackOrder).padStart(2, "0")}</span>
      <h3 className="h-md vent-explorer-card-title">{part.officialName}</h3>
      <p className="body-muted" style={{ marginTop: 12 }}>
        <strong style={{ color: "var(--ink)", fontWeight: 600 }}>Job:</strong> {part.job}
      </p>
      <p className="body-muted" style={{ marginTop: 8 }}>
        <strong style={{ color: "var(--clay)", fontWeight: 600 }}>What goes wrong:</strong>{" "}
        {part.failureMode}
      </p>
      <p className="small body-muted" style={{ marginTop: 10 }}>
        {part.teachingLine}
      </p>
    </article>
  );
}

export function useVentingExplorerState() {
  const [selectedId, setSelectedId] = useState<VentingPartId>("appliance-adapter");
  const [explode, setExplode] = useState(0);
  return { selectedId, setSelectedId, explode, setExplode };
}