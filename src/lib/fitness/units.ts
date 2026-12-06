/**
 * Unit handling shared by the fitness tools.
 *
 * The audience is UK students, so kg and cm are the defaults, but half of the
 * lifting internet works in lb and a fair number of people know their height in
 * feet and inches. Everything is stored and calculated in metric; the units are
 * a display concern only.
 */

export type WeightUnit = "kg" | "lb";
export type HeightUnit = "cm" | "ftin";

export const LB_PER_KG = 2.2046226218;
/** Energy in 1 kg of body mass, the standard planning figure. */
export const KCAL_PER_KG = 7700;

export function lbToKg(lb: number): number {
  return lb / LB_PER_KG;
}

export function kgToLb(kg: number): number {
  return kg * LB_PER_KG;
}

export function toKg(value: number, unit: WeightUnit): number {
  return unit === "kg" ? value : lbToKg(value);
}

export function fromKg(kg: number, unit: WeightUnit): number {
  return unit === "kg" ? kg : kgToLb(kg);
}

export function feetInchesToCm(feet: number, inches: number): number {
  return (feet * 12 + inches) * 2.54;
}

export function cmToFeetInches(cm: number): { feet: number; inches: number } {
  const totalInches = Math.round(cm / 2.54);
  return { feet: Math.floor(totalInches / 12), inches: totalInches % 12 };
}

/** Round to a given number of decimal places, avoiding float noise in the UI. */
export function round(value: number, places = 0): number {
  const factor = 10 ** places;
  return Math.round(value * factor) / factor;
}

/**
 * Round a display weight to something a gym can actually produce: the nearest
 * 2.5 kg or 5 lb by default, which is the smallest jump most plate sets allow
 * on a barbell.
 */
export function roundToIncrement(value: number, increment: number): number {
  if (increment <= 0) return value;
  return Math.round(value / increment) * increment;
}

/**
 * Parse a user-entered number, returning null rather than NaN so callers can
 * distinguish "not filled in yet" from "zero".
 */
export function parseNumber(input: string): number | null {
  const trimmed = input.trim();
  if (trimmed === "") return null;
  const value = Number(trimmed);
  return Number.isFinite(value) ? value : null;
}

/** True when a value is a usable, positive, finite measurement. */
export function isPositive(value: number | null | undefined): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}
