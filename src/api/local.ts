import { ME, co2Of, type Cat, type Impact, type Material, type Pickup, type Post, type Role, type ThanksTag } from '../data'
import type { Key } from '../i18n/en'
import { distanceM, plain, round1, round2, splitByEstimate, today } from '../logic'
import guideItems from './guide-items.json'
import { publicPlaces, publicRoute } from './public-maps'
import { ApiError, type Api, type ReviewItem } from './types'

/**
 * Sample backend that lives in this browser, for the demo site and for working without a server.
 * It follows the same rules as ReCircle_BE; when a rule changes there, change it here too.
 */

const KEY = 'recircle.state.v2'
const RESIDENT = 'Minh Anh'
const COLLECTOR = 'Minh Khoa'

type StoredPickup = Omit<Pickup, 'postId'>
type StoredPost = Omit<Post, 'saves' | 'saved' | 'owner' | 'distM' | 'pickup'> & { baseSaves: number; savedBy: Role[]; pickup?: StoredPickup }
type StoredReview = ReviewItem & { correct?: boolean }
type State = { posts: StoredPost[]; reviews: StoredReview[] }

function seed(): State {
  const post = (id: string, giver: string, giverShares: number, cat: Cat, material: Material, kg: number, qty: number, baseSaves: number, minutesAgo: number, place: Pick<Post, 'area' | 'address' | 'lat' | 'lng'>, pickup?: StoredPickup): StoredPost => ({
    id, giver, giverShares, cat, material, kg, qty, baseSaves, ...place, pickup,
    titleKey: `post.${id}.title` as Key,
    descKey: `post.${id}.desc` as Key,
    createdAt: new Date(Date.now() - minutesAgo * 60_000).toISOString(),
    windowIdx: 0, door: true, savedBy: [], photos: [],
    status: pickup ? 'reserved' : 'posted',
  })
  const by = (collector: string, n: number, onTime: number, time: string): StoredPickup => ({ date: today(), time, status: 'confirmed', collector, collectorPickups: n, collectorOnTime: onTime })
  return {
    posts: [
      post('p1', RESIDENT, 23, 'recyclable', 'pet', 0.4, 12, 4, 12, { area: 'Hải Châu', address: '24 Lê Duẩn, Hải Châu', lat: 16.0705, lng: 108.2125 }, by(COLLECTOR, 120, 98, '17:30')),
      post('p2', 'Thu Hà', 11, 'recyclable', 'cardboard', 3.2, 8, 7, 25, { area: 'Thanh Khê', address: '112 Hàm Nghi, Thanh Khê', lat: 16.0655, lng: 108.2005 }),
      post('p3', 'Quốc Bảo', 8, 'recyclable', 'paper', 5, 2, 2, 60, { area: 'Sơn Trà', address: '35 Ngô Quyền, Sơn Trà', lat: 16.069, lng: 108.234 }),
      post('p4', RESIDENT, 23, 'food', 'food', 1.5, 1, 1, 120, { area: 'Hải Châu', address: '24 Lê Duẩn, Hải Châu', lat: 16.056, lng: 108.2060 }),
      post('p5', 'Văn Tài', 14, 'recyclable', 'alu', 0.45, 30, 5, 180, { area: 'Ngũ Hành Sơn', address: '8 Châu Thị Vĩnh Tế, Ngũ Hành Sơn', lat: 16.043, lng: 108.237 }, by('Hoàng Nam', 41, 95, '18:30')),
    ],
    reviews: [
      { id: 'r1', titleKey: 'admin.i1', confidence: 52, cat: 'recyclable', material: 'pet', answered: true },
      { id: 'r2', titleKey: 'admin.i2', confidence: 64, cat: 'recyclable', material: 'paper', answered: false },
      { id: 'r3', titleKey: 'admin.i3', confidence: 71, cat: 'other', material: 'other', answered: false },
    ],
  }
}

function load(): State {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw) as State
  } catch {
    /* unreadable or unavailable: start fresh */
  }
  return seed()
}

function save(state: State) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    try {
      // photos can exceed the storage quota; keep everything else
      localStorage.setItem(KEY, JSON.stringify({ posts: state.posts.map((p) => ({ ...p, photos: [] })), reviews: state.reviews.map((r) => ({ ...r, photo: undefined })) }))
    } catch {
      /* private mode: the app works, but forgets on reload */
    }
  }
}

export function localApi(): Api {
  let state = load()

  const find = (id: string) => {
    const p = state.posts.find((x) => x.id === id)
    if (!p) throw new ApiError('NOT_FOUND')
    return p
  }
  const isGiver = (p: StoredPost, role: Role) => role === 'resident' && p.giver === RESIDENT
  const isCollector = (p: StoredPost, role: Role) => role === 'collector' && p.pickup?.collector === COLLECTOR
  const need = (ok: boolean, code: string) => {
    if (!ok) throw new ApiError(code)
  }
  const pickupOf = (p: StoredPost) => {
    if (!p.pickup) throw new ApiError('NOT_FOUND')
    return p.pickup
  }

  const view = (p: StoredPost, role: Role): Post => {
    const { baseSaves, savedBy, pickup, address, ...rest } = p
    const mine = isGiver(p, role)
    const collecting = isCollector(p, role)
    return {
      ...rest,
      address: mine || (collecting && pickup?.status !== 'waiting') ? address : undefined,
      distM: distanceM(ME, p),
      saves: baseSaves + savedBy.length,
      saved: savedBy.includes(role),
      owner: mine ? 'me' : 'other',
      pickup: pickup && (mine || collecting) ? { ...pickup, postId: p.id } : undefined,
    }
  }
  const newest = (a: StoredPost, b: StoredPost) => b.createdAt.localeCompare(a.createdAt)
  const update = async <T>(fn: () => T): Promise<T> => {
    const out = fn()
    save(state)
    return out
  }
  const queue = () => {
    const items = state.reviews.filter((r) => r.correct === undefined)
    const done = state.reviews.length - items.length
    const correct = state.reviews.filter((r) => r.correct).length
    return { pending: 21 + items.length, reviewed: 312 + done, accuracy: Math.round((100 * (271 + correct)) / (312 + done)), items }
  }

  return {
    async classify(_photo, hint) {
      await new Promise((r) => setTimeout(r, 700))
      if (hint === 'unsure') return { status: 'unsure', confidence: 52 }
      if (hint === 'rejected') return { status: 'rejected', reason: 'hazard' }
      return { status: 'ok', cat: 'recyclable', material: 'pet', kg: 0.4, qty: 12, confidence: 94, itemKey: 'result.item' }
    },
    feed: async (role) => state.posts.filter((p) => p.status === 'posted' || p.status === 'reserved').sort(newest).map((p) => view(p, role)),
    myPosts: async (role) => state.posts.filter((p) => isGiver(p, role)).sort(newest).map((p) => view(p, role)),
    createPost: (role, d) =>
      update(() => {
        need(role === 'resident', 'WRONG_ROLE')
        const post: StoredPost = { ...d, id: `n${Date.now()}`, giver: RESIDENT, giverShares: 23, createdAt: new Date().toISOString(), baseSaves: 0, savedBy: [], status: 'posted' }
        state.posts.push(post)
        return view(post, role)
      }),
    favorite: (role, id, on) =>
      update(() => {
        const p = find(id)
        p.savedBy = [...p.savedBy.filter((r) => r !== role), ...(on ? [role] : [])]
        return view(p, role)
      }),
    pickups: async (role) =>
      state.posts
        .filter((p) => isCollector(p, role))
        .map((p) => ({ ...pickupOf(p), postId: p.id, post: view(p, role) }))
        .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)),
    reserve: (role, id, { date, time, message }) =>
      update(() => {
        need(role === 'collector', 'WRONG_ROLE')
        const p = find(id)
        need(p.status === 'posted', 'ALREADY_RESERVED')
        need(date >= today(), 'INVALID_DATE')
        p.pickup = { date, time, message, status: p.door ? 'confirmed' : 'waiting', collector: COLLECTOR, collectorPickups: 120, collectorOnTime: 98 }
        p.status = 'reserved'
      }),
    confirmPickup: (role, id) =>
      update(() => {
        const p = find(id)
        need(isGiver(p, role), 'NOT_YOURS')
        need(pickupOf(p).status === 'waiting', 'WRONG_STATUS')
        pickupOf(p).status = 'confirmed'
      }),
    reschedule: (role, id, time) =>
      update(() => {
        const p = find(id)
        need(isGiver(p, role) || isCollector(p, role), 'NOT_YOURS')
        need(p.status === 'reserved', 'WRONG_STATUS')
        pickupOf(p).time = time
      }),
    cancelPickup: (role, id) =>
      update(() => {
        const p = find(id)
        need(isGiver(p, role) || isCollector(p, role), 'NOT_YOURS')
        need(p.status === 'reserved', 'WRONG_STATUS')
        p.pickup = undefined
        p.status = 'posted'
      }),
    // proof and receipt photos are records for the server only, so nothing is kept here
    completePickup: (role, id, { kg, scaleUsed, sorted }) =>
      update(() => {
        const p = find(id)
        need(isCollector(p, role), 'NOT_YOURS')
        need(pickupOf(p).status === 'confirmed', 'WRONG_STATUS')
        Object.assign(pickupOf(p), { kg, scaleUsed, sorted, status: 'completed', completedAt: new Date().toISOString() })
        p.status = 'pickedUp'
      }),
    thank: (role, id, tag: ThanksTag) =>
      update(() => {
        const p = find(id)
        need(isGiver(p, role), 'NOT_YOURS')
        need(pickupOf(p).status === 'completed', 'WRONG_STATUS')
        pickupOf(p).thanks = tag
      }),
    dropoff: (role, { scaleKg, postIds }) =>
      update(() => {
        const loads = postIds.map(find)
        need(scaleKg > 0 && loads.length > 0, 'INVALID_REQUEST')
        need(loads.every((p) => isCollector(p, role)), 'NOT_YOURS')
        need(loads.every((p) => p.status === 'pickedUp'), 'NOT_PICKED_UP')
        splitByEstimate(scaleKg, loads.map((p) => ({ p, kg: pickupOf(p).kg ?? p.kg }))).forEach(({ p, finalKg }) => {
          Object.assign(pickupOf(p), { finalKg, finalCo2: round2(co2Of(p.material, finalKg)) })
          p.status = 'recycled'
        })
      }),
    impact: async (role): Promise<Impact> => {
      const completed = state.posts.filter((p) => (isGiver(p, role) || isCollector(p, role)) && p.pickup?.status === 'completed')
      const recycled = completed.filter((p) => p.status === 'recycled')
      const kgOf = (list: StoredPost[]) => list.reduce((s, p) => s + (p.pickup?.finalKg ?? 0), 0)
      const co2 = recycled.reduce((s, p) => s + (p.pickup?.finalCo2 ?? 0), 0)
      const add = (base: number, m: Material) => round1(base + kgOf(recycled.filter((p) => p.material === m)))
      return {
        co2: round1(18.4 + co2),
        items: 32 + recycled.length,
        kg: round1(41.2 + kgOf(recycled)),
        points: 360 + recycled.length * 12,
        confirmed: recycled.length > 0 && recycled.length === completed.length,
        confirmedCo2: round1(co2),
        weekly: [3.1, 5.4, 4.3, 7.6, 6.2, round1(8.4 + kgOf(recycled))],
        byMaterial: { cardboard: add(18.4, 'cardboard'), pet: add(12.1, 'pet'), paper: add(7.3, 'paper'), alu: add(3.4, 'alu') },
      }
    },
    sendToReviewer: ({ confidence, photo }) =>
      update(() => {
        state.reviews.unshift({ id: `r${Date.now()}`, photo: photo ?? undefined, confidence, cat: 'other', material: 'other', answered: false })
      }),
    reviews: async () => queue(),
    decideReview: (id, { correct }) =>
      update(() => {
        const r = state.reviews.find((x) => x.id === id)
        if (!r) throw new ApiError('NOT_FOUND')
        need(r.correct === undefined, 'ALREADY_REVIEWED')
        r.correct = correct
        return queue()
      }),
    guide: async (q, lang) => {
      const needle = plain(q.trim())
      return guideItems
        .filter((g) => (needle ? Object.values(g.name).some((n) => plain(n).includes(needle)) : g.common))
        .map((g) => ({ id: g.id, cat: g.cat as Cat, material: g.material as Material, name: g.name[lang], tip: g.tip[lang] }))
    },
    places: publicPlaces,
    route: publicRoute,
    reset: () =>
      update(() => {
        state = seed()
      }),
  }
}
