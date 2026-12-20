/**
 * Business rules shared by the UI and (later) the backend.
 * Keep these pure so they are easy to test and to port.
 */

export const round1 = (n: number) => Math.round(n * 10) / 10
export const round2 = (n: number) => Math.round(n * 100) / 100

/**
 * The scrap dealer weighs the whole load once. Each pickup gets a share of that
 * weight in proportion to its estimated weight, rounded to 2 decimals.
 */
export function splitByEstimate<T extends { kg: number }>(scaleKg: number, stops: T[]): (T & { finalKg: number })[] {
  const estSum = stops.reduce((s, r) => s + r.kg, 0) || 1
  return stops.map((r) => ({ ...r, finalKg: round2((scaleKg * r.kg) / estSum) }))
}
