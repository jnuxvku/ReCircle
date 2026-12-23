import type { PickupWithPost, Post, Role } from '../data'
import { ApiError, type Api, type ReviewQueue } from './types'

/** Talks to ReCircle_BE. */
export function httpApi(base: string): Api {
  async function call<T>(method: string, path: string, opts: { role?: Role; body?: unknown } = {}): Promise<T> {
    let res: Response
    try {
      res = await fetch(base + path, {
        method,
        headers: {
          ...(opts.role && { 'X-Role': opts.role }),
          ...(opts.body !== undefined && { 'Content-Type': 'application/json' }),
        },
        body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
        signal: AbortSignal.timeout(30_000),
      })
    } catch {
      throw new ApiError('NETWORK')
    }
    const text = await res.text()
    let data: unknown
    try {
      data = text ? JSON.parse(text) : undefined
    } catch {
      throw new ApiError('UNKNOWN')
    }
    if (!res.ok) throw new ApiError((data as { code?: string } | undefined)?.code ?? 'UNKNOWN')
    return data as T
  }

  // The server sends photo paths; the app needs full URLs
  const withPhotos = (p: Post): Post => ({ ...p, photos: p.photos.map((x) => base + x) })
  const at = (id: string) => encodeURIComponent(id)

  return {
    classify: (image, hint) => call('POST', '/classify', { body: { image, hint } }),
    feed: async (role) => (await call<Post[]>('GET', '/posts', { role })).map(withPhotos),
    myPosts: async (role) => (await call<Post[]>('GET', '/posts/mine', { role })).map(withPhotos),
    createPost: async (role, body) => withPhotos(await call<Post>('POST', '/posts', { role, body })),
    favorite: async (role, id, on) => withPhotos(await call<Post>(on ? 'POST' : 'DELETE', `/posts/${at(id)}/favorite`, { role })),
    pickups: async (role) =>
      role === 'collector' ? (await call<PickupWithPost[]>('GET', '/pickups', { role })).map((p) => ({ ...p, post: withPhotos(p.post) })) : [],
    reserve: (role, id, body) => call('POST', `/posts/${at(id)}/reserve`, { role, body }),
    confirmPickup: (role, id) => call('POST', `/pickups/${at(id)}/confirm`, { role }),
    reschedule: (role, id, time) => call('PATCH', `/pickups/${at(id)}`, { role, body: { time } }),
    cancelPickup: (role, id) => call('DELETE', `/pickups/${at(id)}`, { role }),
    completePickup: (role, id, body) => call('POST', `/pickups/${at(id)}/complete`, { role, body }),
    thank: (role, id, tag) => call('POST', `/pickups/${at(id)}/thanks`, { role, body: { tag } }),
    dropoff: (role, body) => call('POST', '/dropoffs', { role, body }),
    impact: (role) => call('GET', '/impact', { role }),
    sendToReviewer: (body) => call('POST', '/reviews', { body }),
    reviews: async () => reviewPhotos(await call<ReviewQueue>('GET', '/admin/reviews')),
    decideReview: async (id, body) => reviewPhotos(await call<ReviewQueue>('POST', `/admin/reviews/${at(id)}`, { body })),
    guide: (q, lang) => call('GET', `/guide/items?${new URLSearchParams({ q, lang })}`),
    places: (q) => call('GET', `/places?${new URLSearchParams({ q })}`),
    route: (points, optimize) => call('POST', '/route', { body: { points, optimize } }),
    reset: () => call('POST', '/demo/reset'),
  }

  function reviewPhotos(queue: ReviewQueue): ReviewQueue {
    return { ...queue, items: queue.items.map((i) => ({ ...i, photo: i.photo && base + i.photo })) }
  }
}
