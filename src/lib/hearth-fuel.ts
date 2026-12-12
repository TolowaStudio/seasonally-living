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

/** Active chip filter from ?fuel= (initial load, header client nav, popstate). SL-99. */
export function hearthActiveFuelFromParam(raw: string | null | undefined): HearthFuel | null {
  return parseHearthFuelParam(raw);
}

/** Simulate in-page fuel changes when the URL param updates without remounting. SL-99. */
export function hearthActiveFuelAfterUrlParamChange(
  _previous: HearthFuel | null,
  nextFuelParam: string | null | undefined,
): HearthFuel | null {
  return hearthActiveFuelFromParam(nextFuelParam);
}

export function filterFamiliesByFuel<T extends { title: string; fuel?: HearthFuel }>(
  families: T[],
  fuel: HearthFuel | null,
): T[] {
  if (!fuel) return families;
  return families.filter((f) => hearthFuelOf(f) === fuel);
}