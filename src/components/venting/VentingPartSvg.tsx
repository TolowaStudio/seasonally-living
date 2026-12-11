import type { VentingPart } from "@/content/venting-parts";

type Props = {
  partId: string;
  className?: string;
  /** 0–1 assembly progress for scroll stack */
  reveal?: number;
};

/** Stylized isometric part shapes traced from the DuraTech Installation Key layout — not photographic. */
export default function VentingPartSvg({ partId, className, reveal = 1 }: Props) {
  const opacity = reveal <= 0 ? 0.12 : 0.2 + reveal * 0.8;
  const yOffset = (1 - reveal) * 12;

  const common = { opacity, transform: `translateY(${yOffset}px)`, transition: "opacity 0.35s ease, transform 0.35s ease" };

  switch (partId) {
    case "appliance-adapter":
      return (
        <svg viewBox="0 0 120 80" className={className} aria-hidden style={common}>
          <rect x="30" y="50" width="60" height="18" rx="4" fill="var(--ink)" />
          <path d="M45 50 V30 h30 v20" fill="none" stroke="var(--accent)" strokeWidth="4" />
          <ellipse cx="60" cy="28" rx="22" ry="8" fill="var(--paper)" stroke="var(--ink)" strokeWidth="2" />
        </svg>
      );
    case "connector-pipe":
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden style={common}>
          <rect x="52" y="10" width="16" height="95" rx="3" fill="var(--ink)" />
          <rect x="48" y="8" width="24" height="8" rx="2" fill="var(--accent)" />
          <rect x="48" y="100" width="24" height="8" rx="2" fill="var(--accent)" />
        </svg>
      );
    case "ceiling-support-box":
      return (
        <svg viewBox="0 0 140 100" className={className} aria-hidden style={common}>
          <rect x="10" y="30" width="120" height="12" fill="var(--paper2)" stroke="var(--ink)" strokeWidth="2" />
          <rect x="45" y="42" width="50" height="40" rx="4" fill="var(--ink)" opacity="0.85" />
          <rect x="40" y="58" width="60" height="8" fill="var(--accent)" />
        </svg>
      );
    case "chimney-pipe":
      return (
        <svg viewBox="0 0 120 160" className={className} aria-hidden style={common}>
          <rect x="42" y="8" width="36" height="140" rx="6" fill="var(--paper)" stroke="var(--ink)" strokeWidth="4" />
          <rect x="46" y="12" width="28" height="132" rx="4" fill="var(--ink)" opacity="0.75" />
        </svg>
      );
    case "attic-insulation-shield":
      return (
        <svg viewBox="0 0 120 100" className={className} aria-hidden style={common}>
          <polygon points="60,15 95,45 25,45" fill="none" stroke="var(--accent)" strokeWidth="3" />
          <rect x="52" y="40" width="16" height="50" fill="var(--ink)" />
          <ellipse cx="60" cy="92" rx="38" ry="6" fill="var(--paper2)" stroke="var(--ink)" strokeWidth="1" />
        </svg>
      );
    case "roof-flashing":
      return (
        <svg viewBox="0 0 140 90" className={className} aria-hidden style={common}>
          <polygon points="10,70 130,70 70,25" fill="var(--paper2)" stroke="var(--ink)" strokeWidth="2" />
          <rect x="62" y="20" width="16" height="55" fill="var(--ink)" />
          <path d="M35 70 h70" stroke="var(--accent)" strokeWidth="4" />
        </svg>
      );
    case "storm-collar":
      return (
        <svg viewBox="0 0 100 60" className={className} aria-hidden style={common}>
          <ellipse cx="50" cy="40" rx="32" ry="10" fill="var(--accent)" opacity="0.9" />
          <rect x="44" y="8" width="12" height="38" fill="var(--ink)" />
        </svg>
      );
    case "chimney-cap":
      return (
        <svg viewBox="0 0 100 70" className={className} aria-hidden style={common}>
          <path d="M25 45 h50 l-8-25 H33 Z" fill="var(--ink)" />
          <rect x="42" y="45" width="16" height="18" fill="var(--accent)" />
          <line x1="20" y1="30" x2="80" y2="30" stroke="var(--ink)" strokeWidth="3" />
        </svg>
      );
    case "wall-thimble":
      return (
        <svg viewBox="0 0 120 90" className={className} aria-hidden style={common}>
          <rect x="15" y="25" width="90" height="40" rx="6" fill="var(--paper2)" stroke="var(--ink)" strokeWidth="2" />
          <circle cx="60" cy="45" r="18" fill="var(--ink)" />
          <rect x="0" y="40" width="30" height="10" fill="var(--accent)" />
        </svg>
      );
    case "elbow-strap":
      return (
        <svg viewBox="0 0 120 100" className={className} aria-hidden style={common}>
          <path d="M70 20 v40 a25 25 0 0 1 -25 25 H25" fill="none" stroke="var(--ink)" strokeWidth="10" strokeLinecap="round" />
          <rect x="55" y="8" width="20" height="8" fill="var(--accent)" />
        </svg>
      );
    case "tee-cap-support":
      return (
        <svg viewBox="0 0 120 100" className={className} aria-hidden style={common}>
          <rect x="52" y="10" width="16" height="50" fill="var(--ink)" />
          <rect x="20" y="52" width="80" height="12" rx="3" fill="var(--ink)" />
          <circle cx="100" cy="58" r="10" fill="var(--accent)" />
        </svg>
      );
    case "firestop-radiation-shield":
      return (
        <svg viewBox="0 0 120 40" className={className} aria-hidden style={common}>
          <rect x="8" y="8" width="104" height="24" rx="4" fill="var(--paper2)" stroke="var(--ink)" strokeWidth="2" />
          <rect x="50" y="2" width="20" height="36" fill="var(--accent)" opacity="0.85" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden>
          <circle cx="40" cy="40" r="20" fill="var(--paper2)" stroke="var(--ink)" />
        </svg>
      );
  }
}

export function VentingPartLabel({ part }: { part: VentingPart }) {
  return (
    <p className="eyebrow" style={{ marginTop: 8 }}>
      {part.officialName}
    </p>
  );
}