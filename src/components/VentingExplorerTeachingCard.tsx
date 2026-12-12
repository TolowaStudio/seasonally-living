"use client";

import { ventingPartById, type VentingPartId } from "@/content/venting-parts";

export default function VentingExplorerTeachingCard({
  partId,
  id,
}: {
  partId: VentingPartId;
  id?: string;
}) {
  const part = ventingPartById(partId);
  if (!part) throw new Error(`unknown part ${partId}`);

  return (
    <article
      id={id}
      className="card vent-explorer-card"
      aria-live="polite"
      style={{ scrollMarginTop: "var(--nav-h)" }}
    >
      <span className="eyebrow">Part {String(part.stackOrder).padStart(2, "0")}</span>
      <h3 className="h-md vent-explorer-card-title">{part.officialName}</h3>
      <p className="body-muted" style={{ marginTop: 12 }}>
        <strong style={{ color: "var(--ink)", fontWeight: 600 }}>Job:</strong> {part.job}
      </p>
      <p className="body-muted" style={{ marginTop: 8 }}>
        <strong style={{ color: "var(--clay)", fontWeight: 600 }}>What goes wrong:</strong> {part.failureMode}
      </p>
      <p className="small body-muted" style={{ marginTop: 10 }}>
        {part.teachingLine}
      </p>
    </article>
  );
}