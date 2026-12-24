import type { Key } from '../i18n/en'
import type { Lang } from '../i18n'
import type { Cat, Impact, Material, PickupWithPost, Post, Role, Sorted, ThanksTag } from '../data'

export type ClassifyHint = 'ok' | 'unsure' | 'rejected'
export type ClassifyResult =
  | { status: 'ok'; cat: Cat; material: Material; kg: number; qty?: number; confidence: number; itemKey?: Key; item?: string }
  | { status: 'unsure'; confidence: number }
  | { status: 'rejected'; reason: 'hazard' | 'not-recyclable' }

export type NewPost = {
  title: string
  cat: Cat
  material: Material
  kg: number
  qty: number
  windowIdx: number
  door: boolean
  area: string
  address: string
  lat: number
  lng: number
  photos: string[]
}

export type ReviewItem = { id: string; titleKey?: Key; photo?: string; confidence: number; cat: Cat; material: Material; answered: boolean }
export type ReviewQueue = { pending: number; reviewed: number; accuracy: number; items: ReviewItem[] }
export type LatLng = [number, number]
export type Place = { name: string; area: string; lat: number; lng: number }
/** `order` holds indexes into the points that were asked for; `line` follows the roads. */
export type Route = { order: number[]; km: number; min: number; line: LatLng[] }
export type GuideItem = { id: string; cat: Cat; material: Material; name: string; tip: string }

/**
 * Everything the screens need from a backend. There are two: `http.ts` (the real server) and
 * `local.ts` (sample data in this browser). Both follow the same rules, so a screen never
 * needs to know which one it is talking to. See docs/API.md.
 */
export interface Api {
  classify(photo: string | null, hint: ClassifyHint): Promise<ClassifyResult>
  /** posted and reserved posts */
  feed(role: Role): Promise<Post[]>
  myPosts(role: Role): Promise<Post[]>
  createPost(role: Role, post: NewPost): Promise<Post>
  favorite(role: Role, postId: string, on: boolean): Promise<Post>
  /** the collector's pickups; empty for residents */
  pickups(role: Role): Promise<PickupWithPost[]>
  reserve(role: Role, postId: string, body: { date: string; time: string; message?: string }): Promise<unknown>
  confirmPickup(role: Role, postId: string): Promise<unknown>
  reschedule(role: Role, postId: string, time: string): Promise<unknown>
  cancelPickup(role: Role, postId: string): Promise<unknown>
  completePickup(role: Role, postId: string, body: { kg: number; scaleUsed: boolean; sorted: Sorted; photos?: string[] }): Promise<unknown>
  thank(role: Role, postId: string, tag: ThanksTag): Promise<unknown>
  dropoff(role: Role, body: { scaleKg: number; postIds: string[]; receipt?: string }): Promise<unknown>
  impact(role: Role): Promise<Impact>
  sendToReviewer(body: { confidence: number; photo: string | null }): Promise<unknown>
  reviews(): Promise<ReviewQueue>
  decideReview(id: string, body: { correct: boolean; label?: Cat }): Promise<ReviewQueue>
  guide(q: string, lang: Lang): Promise<GuideItem[]>
  /** places in and around Da Nang */
  places(q: string): Promise<Place[]>
  /** road route; the first and last points stay in place, `optimize` reorders those between */
  route(points: LatLng[], optimize: boolean): Promise<Route>
  reset(): Promise<unknown>
}

/** `code` is one of the server's error codes, or NETWORK when it could not be reached. */
export class ApiError extends Error {
  code: string
  constructor(code: string) {
    super(code)
    this.code = code
  }
}

