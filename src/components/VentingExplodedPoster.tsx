"use client";

import Image from "next/image";
import {
  VENTING_EXPLODED_FLYOUTS_ALT,
  VENTING_EXPLODED_FLYOUTS_ID,
} from "@/lib/sl-90-venting-renders";

type Props = {
  className?: string;
};

/** Server-safe labeled stack poster (print / no-WebGL / teaching alongside 3D). */
export default function VentingExplodedPoster({ className }: Props) {
  return (
    <figure className={className ?? "vent-explorer-poster"}>
      <div className="vent-explorer-poster-frame">
        <Image
          src={VENTING_EXPLODED_FLYOUTS_ID}
          alt={VENTING_EXPLODED_FLYOUTS_ALT}
          width={1220}
          height={1175}
          sizes="(max-width: 900px) 100vw, min(520px, 48vw)"
          className="vent-explorer-poster-img"
        />
      </div>
      <figcaption className="small body-muted vent-explorer-poster-caption">
        Twelve labeled DuraTech Class A parts — same names as the counter list and scroll assembly above.
      </figcaption>
    </figure>
  );
}