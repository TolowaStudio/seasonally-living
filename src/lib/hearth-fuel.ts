// SL-75: fuel tagging for /fireplaces collection families (code defaults + Sanity merge).

import type { HearthFuel } from "@/content/types";

export const HEARTH_FUEL_VALUES = ["gas", "electric", "wood", "pellet"] as const satisfies readonly HearthFuel[];
export type { HearthFuel };

export const HEARTH_FUEL_CHIPS: { id: HearthFuel | null; label: string }[] = [
  { id: null, label: "All" },
  { id: "gas", label: "Gas" },
  { id: "electric", label: "Electric" },
  { id: "wood", label: "Wood" },
  { id: "pellet", label: "Pellet" },
];

/** Default fuel per catalog family title (code defaults in pages.ts). */
export const HEARTH_FUEL_BY_FAMILY_TITLE: Record<string, HearthFuel> = {
  "Wood stoves": "wood",
  "Wood inserts": "wood",
  "Pellet stoves": "pellet",
  "Gas fireplaces & inserts": "gas",
  Electric: "electric",
};

export function hearthFuelOf(family: { title: string; fuel?: HearthFuel }): HearthFuel {
  if (family.fuel) return family.fuel;
  const fromTitle = HEARTH_FUEL_BY_FAMILY_TITLE[family.title];
  if (!fromTitle) throw new Error(`unknown hearth fuel for family “${family.title}”`);
  return fromTitle;
}

export function parseHearthFuelParam(raw: string | null | undefined): HearthFuel | null {
  if (!raw) return null;
  return (HEARTH_FUEL_VALUES as readonly string[]).includes(raw) ? (raw as HearthFuel) : null;
}

/** Active chip filter from ?fuel= (cold load, header client nav, and back/forward). */
export function activeFuelFromUrlParam(raw: string | null | undefined): HearthFuel | null {
  return parseHearthFuelParam(raw);
}

export type HearthFuelManualOverride = {
  fuel: HearthFuel | null;
  /** `searchParams.get("fuel")` when the user picked a chip (replaceState path). */
  fuelParamAtPick: string | null;
};

/** Chip override after `expireHearthFuelManualOnParamChange` (SL-99 round 2). */
export function effectiveHearthFuelManual(
  manual: HearthFuelManualOverride | null,
  overrideExpired: boolean,
  fuelParam: string | null,
): HearthFuelManualOverride | null {
  if (overrideExpired || manual === null) return null;
  if (fuelParam !== manual.fuelParamAtPick) return null;
  return manual;
}

/** Expire chip override on the first router ?fuel= change away from pick-time param. */
export function expireHearthFuelManualOnParamChange(
  prevFuelParam: string | null,
  fuelParam: string | null,
  manual: HearthFuelManualOverride | null,
  overrideExpired: boolean,
): boolean {
  if (overrideExpired || manual === null || prevFuelParam === fuelParam) return overrideExpired;
  if (prevFuelParam === manual.fuelParamAtPick && fuelParam !== manual.fuelParamAtPick) return true;
  return overrideExpired;
}

/** URL drives the filter; chip picks win only while Next searchParams still match pick time. */
export function resolveHearthActiveFuel(
  fuelParam: string | null,
  manual: HearthFuelManualOverride | null,
): HearthFuel | null {
  const urlActive = activeFuelFromUrlParam(fuelParam);
  if (manual !== null && manual.fuelParamAtPick === fuelParam) return manual.fuel;
  return urlActive;
}

export function filterFamiliesByFuel<T extends { title: string; fuel?: HearthFuel }>(
  families: T[],
  fuel: HearthFuel | null,
): T[] {
  if (!fuel) return families;
  return families.filter((f) => hearthFuelOf(f) === fuel);
}