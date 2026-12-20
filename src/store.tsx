import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  BASE_IMPACT,
  SEED_PICKUPS,
  SEED_POSTS,
  co2Of,
  fmtTime,
  round1,
  timeParts,
  type Cat,
  type Pickup,
  type Post,
  type Status,
} from './data'

export type Role = 'resident' | 'collector'
export type Sorted = 'yes' | 'partly' | 'no'
export type Completed = { kg: number; sorted: Sorted }
export type Dropoff = { confirmed: boolean; scaleKg: number }
export type Draft = { cat: Cat; title: string; qty: number; kg: number; windowIdx: number; door: boolean; photos: string[] }

type Store = {
  role: Role
  setRole: (r: Role) => void
  posts: Post[]
  getPost: (id: string) => Post | undefined
  addPost: (d: Draft) => string
  setStatus: (id: string, s: Status) => void
  draft: Draft
  setDraft: (d: Partial<Draft>) => void
  selected: string[]
  toggleSelected: (id: string) => void
  setSelected: (ids: string[]) => void
  routeIds: string[]
  setRouteIds: (ids: string[]) => void
  pickups: Pickup[]
  reserve: (postId: string, time: string) => void
  completed: Record<string, Completed>
  completePickup: (postId: string, c: Completed) => void
  dropoff: Dropoff
  setScaleKg: (kg: number) => void
  confirmDropoff: () => void
  // derived
  routeStops: { post: Post; time: string; kg: number }[]
  routeKm: number
  routeMin: number
  impact: { co2: number; items: number; kg: number; points: number; confirmed: boolean }
  defaultScale: number
  favs: string[]
  toggleFav: (id: string) => void
  loggedIn: boolean
  phone: string
  logIn: (phone: string) => void
  photo: string | null
  setPhoto: (src: string | null) => void
  resetDemo: () => void
}

const Ctx = createContext<Store | null>(null)

const STORE_KEY = 'recircle.state.v1'
type Saved = {
  role: Role
  posts: Post[]
  pickups: Pickup[]
  completed: Record<string, Completed>
  routeIds: string[]
  dropoff: { confirmed: boolean; scaleKg: number | null }
  favs: string[]
  loggedIn: boolean
  phone: string
}
function loadSaved(): Partial<Saved> {
  try {
    const raw = localStorage.getItem(STORE_KEY)
    return raw ? (JSON.parse(raw) as Partial<Saved>) : {}
  } catch {
    return {}
  }
}

const DEFAULT_DRAFT: Draft = { cat: 'recyclable', title: '', qty: 12, kg: 0.4, windowIdx: 0, door: true, photos: [] }

export function StoreProvider({ children }: { children: ReactNode }) {
  const [saved] = useState(loadSaved)
  const [role, setRole] = useState<Role>(saved.role ?? 'resident')
  const [posts, setPosts] = useState<Post[]>(saved.posts ?? SEED_POSTS)
  const [draft, setDraftState] = useState<Draft>(DEFAULT_DRAFT)
  const [selected, setSelected] = useState<string[]>([])
  const [routeIds, setRouteIds] = useState<string[]>(saved.routeIds ?? [])
  const [pickups, setPickups] = useState<Pickup[]>(saved.pickups ?? SEED_PICKUPS)
  const [completed, setCompleted] = useState<Record<string, Completed>>(saved.completed ?? {})
  const [dropoffState, setDropoffState] = useState<{ confirmed: boolean; scaleKg: number | null }>(saved.dropoff ?? { confirmed: false, scaleKg: null })
  const [favs, setFavs] = useState<string[]>(saved.favs ?? [])
  const [loggedIn, setLoggedIn] = useState<boolean>(saved.loggedIn ?? false)
  const [phone, setPhone] = useState<string>(saved.phone ?? '')
  const [photo, setPhoto] = useState<string | null>(null)

  useEffect(() => {
    try {
      const data: Saved = { role, posts, pickups, completed, routeIds, dropoff: dropoffState, favs, loggedIn, phone }
      try {
        localStorage.setItem(STORE_KEY, JSON.stringify(data))
      } catch {
        // photos can exceed the storage quota; keep everything else
        localStorage.setItem(STORE_KEY, JSON.stringify({ ...data, posts: posts.map((p) => ({ ...p, photos: undefined })) }))
      }
    } catch {
      /* storage can be unavailable (private mode, quota); the app still works without it */
    }
  }, [role, posts, pickups, completed, routeIds, dropoffState, favs, loggedIn, phone])

  const toggleFav = useCallback((id: string) => {
    setFavs((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id]))
  }, [])

  const resetDemo = useCallback(() => {
    try {
      localStorage.removeItem(STORE_KEY)
    } catch {
      /* ignore */
    }
    window.location.hash = '#/'
    window.location.reload()
  }, [])

  const getPost = useCallback((id: string) => posts.find((p) => p.id === id), [posts])

  const addPost = useCallback((d: Draft) => {
    const id = `n${Date.now()}`
    const mat = d.cat === 'food' ? 'food' : 'pet'
    const post: Post = {
      id,
      title: d.title || 'PET bottles',
      area: 'Hải Châu',
      ago: 'new',
      cat: d.cat,
      material: mat,
      kg: d.kg,
      qty: d.qty,
      saves: 0,
      giver: 'Me',
      giverShares: 3,
      distM: 0,
      pos: { x: 25, y: 45 },
      owner: 'me',
      status: 'posted',
      photos: d.photos.length ? d.photos : undefined,
    }
    setPosts((ps) => [post, ...ps])
    return id
  }, [])

  const setStatus = useCallback((id: string, s: Status) => {
    setPosts((ps) => ps.map((p) => (p.id === id ? { ...p, status: s } : p)))
  }, [])

  const setDraft = useCallback((d: Partial<Draft>) => setDraftState((x) => ({ ...x, ...d })), [])

  const toggleSelected = useCallback((id: string) => {
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))
  }, [])

  const reserve = useCallback((postId: string, time: string) => {
    setPickups((list) => {
      const rest = list.filter((p) => p.postId !== postId)
      return [...rest, { postId, time, status: 'confirmed' as const, hand: false }].sort((a, b) => timeParts(a.time) - timeParts(b.time))
    })
  }, [])

  const completePickup = useCallback((postId: string, c: Completed) => {
    setCompleted((m) => ({ ...m, [postId]: c }))
  }, [])

  const routeStops = useMemo(() => {
    const ids = routeIds.length ? routeIds : pickups.map((p) => p.postId)
    const base = 17 * 60 + 30
    return ids
      .map((id, i) => {
        const post = posts.find((p) => p.id === id)
        if (!post) return null
        const pk = pickups.find((p) => p.postId === id)
        const time = pk ? pk.time : fmtTime(base + i * 15)
        const kg = completed[id]?.kg ?? post.kg
        return { post, time, kg }
      })
      .filter((x): x is { post: Post; time: string; kg: number } => x !== null)
      .sort((a, b) => timeParts(a.time) - timeParts(b.time))
  }, [routeIds, pickups, posts, completed])

  const routeKm = round1(routeStops.length * 1.35)
  const routeMin = Math.max(0, routeStops.length * 9 - 1)

  const estSum = routeStops.reduce((s, r) => s + r.post.kg, 0)
  const defaultScale = round1(estSum * 1.07)
  const dropoff: Dropoff = { confirmed: dropoffState.confirmed, scaleKg: dropoffState.scaleKg ?? defaultScale }

  const impact = useMemo(() => {
    let co2 = BASE_IMPACT.co2
    let kg = BASE_IMPACT.kg
    let items = BASE_IMPACT.items
    let points = BASE_IMPACT.points
    if (dropoffState.confirmed && routeStops.length) {
      const scale = dropoffState.scaleKg ?? defaultScale
      const est = routeStops.reduce((s, r) => s + r.kg, 0) || 1
      routeStops.forEach((r) => {
        const final = (scale * r.kg) / est
        co2 += co2Of(r.post.material, final)
      })
      kg += scale
      items += routeStops.length
      points += routeStops.length * 12
    }
    return { co2: round1(co2), items, kg: round1(kg), points, confirmed: dropoffState.confirmed }
  }, [dropoffState, routeStops, defaultScale])

  const value: Store = {
    role,
    setRole,
    posts,
    getPost,
    addPost,
    setStatus,
    draft,
    setDraft,
    selected,
    toggleSelected,
    setSelected,
    routeIds,
    setRouteIds,
    pickups,
    reserve,
    completed,
    completePickup,
    dropoff,
    setScaleKg: (kg) => setDropoffState((s) => ({ ...s, scaleKg: kg })),
    confirmDropoff: () => setDropoffState((s) => ({ ...s, confirmed: true })),
    routeStops,
    routeKm,
    routeMin,
    impact,
    defaultScale,
    favs,
    toggleFav,
    loggedIn,
    phone,
    logIn: (ph: string) => {
      setPhone(ph)
      setLoggedIn(true)
    },
    photo,
    setPhoto,
    resetDemo,
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useStore must be used inside StoreProvider')
  return v
}
