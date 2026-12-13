import type { VentingPartId } from "@/content/venting-parts";

const stroke = "var(--ink)";
const fill = "var(--sand)";
const accent = "var(--clay)";

/** Simplified inline SVG silhouettes (DuraTech isometric lineage) — identity and stack order, not engineering drawings. */
export function VentingPartSvg({ id, active }: { id: VentingPartId; active?: boolean }) {
  const hi = active ? accent : stroke;
  const body = (() => {
    switch (id) {
      case "appliance-adapter":
        return (
          <>
            <rect x="34" y="78" width="32" height="12" rx="2" fill={fill} stroke={hi} strokeWidth="2" />
            <path d="M38 78V58h24v20" fill="none" stroke={hi} strokeWidth="2" />
          </>
        );
      case "connector-pipe":
        return (
          <>
            <rect x="40" y="20" width="20" height="56" rx="2" fill={fill} stroke={hi} strokeWidth="2" />
            <rect x="43" y="24" width="14" height="48" rx="1" fill="none" stroke={hi} strokeWidth="1" opacity="0.5" />
          </>
        );
      case "ceiling-support-box":
        return (
          <>
            <rect x="12" y="44" width="76" height="14" rx="2" fill={fill} stroke={hi} strokeWidth="2" />
            <rect x="38" y="20" width="24" height="24" fill="none" stroke={hi} strokeWidth="2" />
            <line x1="10" y1="51" x2="90" y2="51" stroke={hi} strokeWidth="1" strokeDasharray="4 3" />
          </>
        );
      case "chimney-pipe":
        return (
          <>
            <rect x="36" y="8" width="28" height="72" rx="3" fill={fill} stroke={hi} strokeWidth="2.5" />
            <rect x="41" y="14" width="18" height="60" rx="1" fill="none" stroke={hi} strokeWidth="1" opacity="0.45" />
          </>
        );
      case "attic-insulation-shield":
        return (
          <>
            <rect x="28" y="24" width="44" height="52" rx="4" fill="none" stroke={hi} strokeWidth="2" strokeDasharray="6 4" />
            <rect x="40" y="32" width="20" height="40" rx="2" fill={fill} stroke={hi} strokeWidth="2" />
          </>
        );
      case "firestop-radiation-shield":
        return (
          <>
            <ellipse cx="50" cy="52" rx="34" ry="8" fill={fill} stroke={hi} strokeWidth="2" />
            <rect x="42" y="28" width="16" height="24" fill="none" stroke={hi} strokeWidth="2" />
          </>
        );
      case "elbow-strap":
        return (
          <>
            <path d="M50 20v28h-22v16" fill="none" stroke={hi} strokeWidth="3" strokeLinejoin="round" />
            <rect x="20" y="60" width="30" height="8" rx="2" fill={fill} stroke={hi} strokeWidth="1.5" />
          </>
        );
      case "tee-cap-support":
        return (
          <>
            <path d="M50 24v20M30 44h40" stroke={hi} strokeWidth="3" strokeLinecap="round" />
            <circle cx="50" cy="24" r="6" fill={fill} stroke={hi} strokeWidth="2" />
            <rect x="46" y="44" width="8" height="28" fill={fill} stroke={hi} strokeWidth="2" />
          </>
        );
      case "wall-thimble":
        return (
          <>
            <rect x="18" y="30" width="64" height="40" rx="4" fill={fill} stroke={hi} strokeWidth="2" />
            <circle cx="50" cy="50" r="14" fill="var(--base)" stroke={hi} strokeWidth="2" />
          </>
        );
      case "flashing":
        return (
          <>
            <path d="M16 62 L50 34 L84 62 Z" fill={fill} stroke={hi} strokeWidth="2" strokeLinejoin="round" />
            <rect x="44" y="20" width="12" height="24" fill={fill} stroke={hi} strokeWidth="2" />
          </>
        );
      case "storm-collar":
        return (
          <>
            <ellipse cx="50" cy="58" rx="22" ry="6" fill={fill} stroke={hi} strokeWidth="2" />
            <rect x="44" y="24" width="12" height="34" fill={fill} stroke={hi} strokeWidth="2" />
          </>
        );
      case "chimney-cap":
        return (
          <>
            <path d="M30 48h40l-6 16H36l-6-16z" fill={fill} stroke={hi} strokeWidth="2" strokeLinejoin="round" />
            <rect x="44" y="20" width="12" height="28" fill={fill} stroke={hi} strokeWidth="2" />
            <line x1="36" y1="48" x2="64" y2="48" stroke={hi} strokeWidth="1.5" />
          </>
        );
      default: {
        const _exhaustive: never = id;
        return _exhaustive;
      }
    }
  })();

  return (
    <svg viewBox="0 0 100 100" role="img" aria-hidden className="vent-part-svg">
      {body}
    </svg>
  );
}