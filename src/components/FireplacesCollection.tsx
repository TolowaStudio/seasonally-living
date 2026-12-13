"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import Reveal from "@/components/RevealWrapper";
import SectionHead from "@/components/SectionHead";
import type { HearthFuel } from "@/content/types";
import {
  HEARTH_FUEL_CHIPS,
  effectiveHearthFuelManual,
  expireHearthFuelManualOnParamChange,
  filterFamiliesByFuel,
  resolveHearthActiveFuel,
  type HearthFuelManualOverride,
} from "@/lib/hearth-fuel";

export type FireplaceFamilyCard = {
  kicker: string;
  title: string;
  body: string;
  fuel?: HearthFuel;
  models: { name: string; href?: string }[];
};

type Props = {
  kicker: string;
  title: string;
  lead: string;
  note: string;
  families: FireplaceFamilyCard[];
};

export default function FireplacesCollection({ kicker, title, lead, note, families }: Props) {
  const searchParams = useSearchParams();
  const fuelParam = searchParams.get("fuel");
  const [manual, setManual] = useState<HearthFuelManualOverride | null>(null);
  const [prevFuelParam, setPrevFuelParam] = useState(fuelParam);
  const [overrideExpired, setOverrideExpired] = useState(false);

  if (fuelParam !== prevFuelParam) {
    const nextExpired = expireHearthFuelManualOnParamChange(
      prevFuelParam,
      fuelParam,
      manual,
      overrideExpired,
    );
    setPrevFuelParam(fuelParam);
    if (nextExpired !== overrideExpired) {
      setOverrideExpired(nextExpired);
    }
  }

  const active = resolveHearthActiveFuel(
    fuelParam,
    effectiveHearthFuelManual(manual, overrideExpired, fuelParam),
  );

  useEffect(() => {
    const onPop = () => {
      setOverrideExpired(false);
      setManual(null);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const syncUrl = useCallback((fuel: HearthFuel | null) => {
    const url = new URL(window.location.href);
    if (fuel) url.searchParams.set("fuel", fuel);
    else url.searchParams.delete("fuel");
    const qs = url.searchParams.toString();
    window.history.replaceState(null, "", qs ? `${url.pathname}?${qs}${url.hash}` : `${url.pathname}${url.hash}`);
  }, []);

  const pick = (fuel: HearthFuel | null) => {
    setOverrideExpired(false);
    setManual({ fuel, fuelParamAtPick: fuelParam });
    syncUrl(fuel);
  };

  const shown = filterFamiliesByFuel(families, active);
  const total = families.length;

  return (
  <>
    <SectionHead kicker={kicker} title={title} lead={lead} />
    <div className="hearth-fuel-bar" style={{ marginTop: 28 }}>
      <div className="hearth-fuel-chips" role="group" aria-label="Filter by fuel type">
        {HEARTH_FUEL_CHIPS.map((chip) => {
          const on = chip.id === active;
          return (
            <button
              key={chip.label}
              type="button"
              className={`chip${on ? " active" : ""}`}
              aria-pressed={on}
              onClick={() => pick(chip.id)}
            >
              {chip.label}
            </button>
          );
        })}
      </div>
      <p className="small body-muted" style={{ marginTop: 12 }} aria-live="polite">
        Showing {shown.length} of {total}
      </p>
    </div>
    <div className="grid-4" style={{ marginTop: 32 }}>
      {shown.map((f, i) => (
        <Reveal key={f.title} delay={i * 90} className="card hearth-family-card" style={{ padding: 30, display: "flex", flexDirection: "column" }}>
          <span className="eyebrow">{f.kicker}</span>
          <h3 className="h-md" style={{ marginTop: 12 }}>{f.title}</h3>
          <p className="body-muted" style={{ marginTop: 12, flex: 1 }}>{f.body}</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 22 }}>
            {f.models.map((m) =>
              m.href ? (
                <Link key={m.name} href={m.href} className="chip">{m.name}</Link>
              ) : (
                <span key={m.name} className="chip" style={{ cursor: "default" }}>{m.name}</span>
              ),
            )}
          </div>
        </Reveal>
      ))}
    </div>
    <p className="small body-muted" style={{ marginTop: 22 }}>{note}</p>
    <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 28 }}>
      <Link href="/fireplaces/gas" className="btn btn-outline">Gas fireplaces & inserts</Link>
      <Link href="/fireplaces/electric" className="btn btn-outline">Electric fireplaces</Link>
      <Link href="/hearth-supplies" className="btn btn-outline">Mantels & venting supplies</Link>
      <Link href="/service" className="btn btn-outline">Venting service</Link>
    </div>
  </>
  );
}