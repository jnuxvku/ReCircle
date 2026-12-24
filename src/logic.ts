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

/** Keeps a weight field to one decimal number while typing. Accepts the Vietnamese decimal comma. */
export function cleanDecimal(text: string): string {
  const [head, ...rest] = text.replace(/,/g, '.').replace(/[^\d.]/g, '').split('.')
  return rest.length ? `${head}.${rest.join('')}` : head
}

/** Lower case without accents, so "le duan" finds "Lê Duẩn". */
export const plain = (s: string) => s.toLowerCase().replace(/đ/g, 'd').normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC')

/** Distance in metres, rounded to 50 m. */
export function distanceM(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const rad = (d: number) => (d * Math.PI) / 180
  const h =
    Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2
  return Math.round((2 * 6_371_000 * Math.asin(Math.sqrt(h))) / 50) * 50
}

/* ---------- days and times, always in Da Nang (UTC+7) ---------- */

const TZ = 'Asia/Ho_Chi_Minh'
/** YYYY-MM-DD */
export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
/** HH:mm of an ISO timestamp */
export const clock = (iso: string) => new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit' }).format(new Date(iso))
export const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10)
export const weekday = (day: string) => new Date(`${day}T00:00:00Z`).getUTCDay()

export const toMinutes = (time: string) => {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + m
}
export const fromMinutes = (n: number) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`
