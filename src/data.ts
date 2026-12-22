import type { Key } from './i18n/en'

export type Role = 'resident' | 'collector'
export type Cat = 'recyclable' | 'food' | 'other' | 'hazard'
export type Material = 'pet' | 'cardboard' | 'paper' | 'alu' | 'food' | 'other'
export type Status = 'posted' | 'reserved' | 'pickedUp' | 'recycled'
export type Sorted = 'yes' | 'partly' | 'no'
export type ThanksTag = 'onTime' | 'friendly' | 'careful'

/** A post as the current role may see it. `address` and `pickup` are missing when they are not theirs to see. */
export type Post = {
  id: string
  titleKey?: Key
  title?: string
  descKey?: Key
  desc?: string
  area: string
  address?: string
  lat: number
  lng: number
  distM: number
  createdAt: string
  cat: Cat
  material: Material
  kg: number
  qty: number
  windowIdx: number
  door: boolean
  saves: number
  saved: boolean
  giver: string
  giverShares: number
  owner: 'me' | 'other'
  status: Status
  photos: string[]
  pickup?: Pickup
}

export type Pickup = {
  postId: string
  /** YYYY-MM-DD, Da Nang time */
  date: string
  time: string
  /** waiting: a hand-over the giver still has to confirm */
  status: 'waiting' | 'confirmed' | 'completed'
  message?: string
  collector: string
  collectorPickups: number
  collectorOnTime: number
  /** the collector's weight */
  kg?: number
  scaleUsed?: boolean
  sorted?: Sorted
  completedAt?: string
  thanks?: ThanksTag
  /** set once at the scrap dealer */
  finalKg?: number
  finalCo2?: number
}
export type PickupWithPost = Pickup & { post: Post }

export type Impact = {
  co2: number
  items: number
  kg: number
  points: number
  confirmed: boolean
  confirmedCo2: number
  weekly: number[]
  byMaterial: Record<'cardboard' | 'pet' | 'paper' | 'alu', number>
}

// Sample CO2e factors (kg CO2e avoided per kg). Placeholder values; the final ones come from EPA WARM v16.
export const FACTOR: Record<Material, number> = { pet: 1.5, cardboard: 1.3, paper: 1.28, alu: 9, food: 0.2, other: 0 }

export const co2Of = (material: Material, kg: number) => kg * FACTOR[material]
export { round1 } from './logic'

/** Where "you are here" is on the map. */
export const ME = { lat: 16.064, lng: 108.2085 }
export const ROUTE_START = { lat: 16.061, lng: 108.203 }
export const DEALER = { lat: 16.071, lng: 108.222 }

export const DROPOFFS = [
  { id: 'd1', nameKey: 'guide.d1' as Key, subKey: 'guide.d1s' as Key, lat: 16.0695, lng: 108.2106 },
  { id: 'd2', nameKey: 'guide.d2' as Key, subKey: 'guide.d2s' as Key, lat: 16.064, lng: 108.1954 },
]

/** Sample pickup spots for new posts, until the app has a real address picker. */
export const SPOTS = [
  { area: 'Hải Châu', address: 'Lê Duẩn St, Hải Châu', lat: 16.0713, lng: 108.215 },
  { area: 'Hải Châu', address: 'Nguyễn Văn Linh St, Hải Châu', lat: 16.0605, lng: 108.212 },
]

/** Pickup windows a giver can offer, and the times a collector can pick in each. */
export const WINDOWS: { key: Key; hours: string; slots: string[] }[] = [
  { key: 'write.window1', hours: '17:00 – 20:00', slots: ['17:00', '17:30', '18:00', '18:30', '19:00', '19:30'] },
  { key: 'write.window2', hours: '08:00 – 11:00', slots: ['08:00', '08:30', '09:00', '09:30', '10:00', '10:30'] },
  { key: 'write.window3', hours: '09:00 – 20:00', slots: ['09:00', '11:00', '13:00', '15:00', '17:00', '19:00'] },
]
