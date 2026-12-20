import type { Key } from './i18n/en'

export type Cat = 'recyclable' | 'food' | 'other' | 'hazard'
export type Material = 'pet' | 'cardboard' | 'paper' | 'alu' | 'food'
export type Status = 'posted' | 'reserved' | 'pickedUp' | 'recycled' | 'cancelled'

export type Post = {
  id: string
  titleKey?: Key
  title?: string
  descKey?: Key
  area: string
  ago: { unit: 'min' | 'hour'; n: number } | 'new'
  cat: Cat
  material: Material
  kg: number
  qty: number
  saves: number
  giver: string
  giverShares: number
  distM: number
  pos: { x: number; y: number }
  owner: 'me' | 'other'
  status: Status
  reservedByOther?: boolean
  photos?: string[]
}

// Sample CO2e factors (kg CO2e avoided per kg). Placeholder values; the final ones come from EPA WARM v16.
export const FACTOR: Record<Material, number> = { pet: 1.5, cardboard: 1.3, paper: 1.28, alu: 9, food: 0.2 }

export const co2Of = (material: Material, kg: number) => kg * FACTOR[material]
export const round1 = (n: number) => Math.round(n * 10) / 10

export const SEED_POSTS: Post[] = [
  { id: 'p1', titleKey: 'post.p1.title', descKey: 'post.p1.desc', area: 'Hải Châu', ago: { unit: 'min', n: 12 }, cat: 'recyclable', material: 'pet', kg: 0.4, qty: 12, saves: 4, giver: 'Minh Anh', giverShares: 23, distM: 300, pos: { x: 17, y: 30 }, owner: 'other', status: 'posted' },
  { id: 'p2', titleKey: 'post.p2.title', descKey: 'post.p2.desc', area: 'Thanh Khê', ago: { unit: 'min', n: 25 }, cat: 'recyclable', material: 'cardboard', kg: 3.2, qty: 8, saves: 7, giver: 'Thu Hà', giverShares: 11, distM: 350, pos: { x: 50, y: 58 }, owner: 'other', status: 'posted' },
  { id: 'p3', titleKey: 'post.p3.title', descKey: 'post.p3.desc', area: 'Sơn Trà', ago: { unit: 'hour', n: 1 }, cat: 'recyclable', material: 'paper', kg: 5, qty: 2, saves: 2, giver: 'Quốc Bảo', giverShares: 8, distM: 900, pos: { x: 73, y: 36 }, owner: 'other', status: 'posted' },
  { id: 'p4', titleKey: 'post.p4.title', descKey: 'post.p4.desc', area: 'Hải Châu', ago: { unit: 'hour', n: 2 }, cat: 'food', material: 'food', kg: 1.5, qty: 1, saves: 1, giver: 'Lan Anh', giverShares: 5, distM: 450, pos: { x: 40, y: 74 }, owner: 'other', status: 'posted' },
  { id: 'p5', titleKey: 'post.p5.title', descKey: 'post.p5.desc', area: 'Ngũ Hành Sơn', ago: { unit: 'hour', n: 3 }, cat: 'recyclable', material: 'alu', kg: 0.45, qty: 30, saves: 5, giver: 'Văn Tài', giverShares: 14, distM: 1800, pos: { x: 76, y: 68 }, owner: 'other', status: 'reserved', reservedByOther: true },
  // my own shares (resident view)
  { id: 'm1', titleKey: 'post.p1.title', descKey: 'post.p1.desc', area: 'Hải Châu', ago: { unit: 'min', n: 12 }, cat: 'recyclable', material: 'pet', kg: 0.4, qty: 12, saves: 4, giver: 'Me', giverShares: 3, distM: 0, pos: { x: 20, y: 40 }, owner: 'me', status: 'reserved' },
  { id: 'm2', titleKey: 'post.p2.title', descKey: 'post.p2.desc', area: 'Thanh Khê', ago: { unit: 'hour', n: 1 }, cat: 'recyclable', material: 'cardboard', kg: 3.2, qty: 8, saves: 2, giver: 'Me', giverShares: 3, distM: 0, pos: { x: 30, y: 50 }, owner: 'me', status: 'posted' },
]

export type Pickup = { postId: string; time: string; status: 'confirmed' | 'waiting'; hand: boolean }

export const SEED_PICKUPS: Pickup[] = [
  { postId: 'p1', time: '17:30', status: 'confirmed', hand: false },
  { postId: 'p2', time: '17:45', status: 'confirmed', hand: false },
  { postId: 'p3', time: '18:05', status: 'confirmed', hand: true },
]

export const DROPOFFS = [
  { id: 'd1', nameKey: 'guide.d1' as Key, subKey: 'guide.d1s' as Key, pos: { x: 30, y: 44 } },
  { id: 'd2', nameKey: 'guide.d2' as Key, subKey: 'guide.d2s' as Key, pos: { x: 62, y: 24 } },
]

export const BASE_IMPACT = { co2: 18.4, items: 32, kg: 41.2, points: 360 }
export const WEEKLY = [3.1, 5.4, 4.3, 7.6, 6.2, 8.4]
export const BY_MATERIAL: { key: Key; kg: number }[] = [
  { key: 'impact.cardboard', kg: 18.4 },
  { key: 'impact.pet', kg: 12.1 },
  { key: 'impact.paper', kg: 7.3 },
  { key: 'impact.alu', kg: 3.4 },
]

export const timeParts = (t: string) => {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}
export const fmtTime = (mins: number) => `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`
