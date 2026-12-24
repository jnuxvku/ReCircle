import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ApiError, api, type ClassifyResult } from './api'
import { ME, round1, type Impact, type PickupWithPost, type Post, type Role } from './data'
import type { Key } from './i18n/en'
import { distanceM, today } from './logic'
import { inArea } from './api/public-maps'

export type Draft = {
  cat: ClassifiedOk['cat']
  /** what the AI (or the follow-up answer) said, kept so a category change can be undone */
  aiMaterial: ClassifiedOk['material']
  material: ClassifiedOk['material']
  kg: number
  qty: number
  /** null when the user answered the follow-up question */
  confidence: number | null
  itemKey?: Key
  item?: string
}
type ClassifiedOk = Extract<ClassifyResult, { status: 'ok' }>

const DEFAULT_DRAFT: Draft = { cat: 'recyclable', aiMaterial: 'pet', material: 'pet', kg: 0.4, qty: 12, confidence: 94, itemKey: 'result.item' }

type Data = { feed: Post[]; mine: Post[]; pickups: PickupWithPost[]; impact: Impact }

type Store = {
  role: Role
  setRole: (r: Role) => void
  /** null until the first load finishes */
  data: Data | null
  /** set when the last load failed */
  loadError: boolean
  /** the first load is still trying to reach the server */
  waking: boolean
  reload: () => void
  getPost: (id: string) => Post | undefined
  /**
   * Runs one change as a role, then reloads. Switches the app to that role.
   * Returns false, and shows a message, when the backend refused it.
   */
  act: (role: Role, change: () => Promise<unknown>) => Promise<boolean>
  busy: boolean
  toggleFav: (post: Post) => void
  draft: Draft
  setDraft: (d: Partial<Draft>) => void
  startDraft: (d: Draft | null) => void
  photo: string | null
  setPhoto: (src: string | null) => void
  selected: string[]
  setSelected: (ids: string[]) => void
  /** today's stops that have not reached the scrap dealer yet, in time order */
  routeStops: { post: Post; time: string; kg: number; done: boolean }[]
  routeKm: number
  routeMin: number
  /** the phone's position, or the sample one until the user shares it */
  me: { lat: number; lng: number }
  /** asks for the phone's position; the message to show when it cannot be used */
  locate: () => Promise<Key | null>
  error: Key | null
  showError: (e: unknown) => void
  resetDemo: () => void
}

/** A free server sleeps when idle and needs a few minutes to wake, so the first load keeps trying. */
const WAKE_MS = 5 * 60_000
const RETRY_MS = 4_000

const Ctx = createContext<Store | null>(null)
const ROLE_KEY = 'recircle.role'

function savedRole(): Role {
  try {
    return localStorage.getItem(ROLE_KEY) === 'collector' ? 'collector' : 'resident'
  } catch {
    return 'resident'
  }
}

function errorKey(e: unknown): Key {
  const code = e instanceof ApiError ? e.code : ''
  if (code === 'NETWORK') return 'error.network'
  if (code === 'MAP_UNAVAILABLE') return 'error.map'
  if (code === 'ALREADY_RESERVED') return 'error.reserved'
  if (code === 'INVALID_PHOTO' || code === 'PHOTO_TOO_LARGE') return 'error.photo'
  if (code === 'WRONG_STATUS' || code === 'NOT_FOUND') return 'error.changed'
  return 'error.generic'
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [role, setRoleState] = useState<Role>(savedRole)
  const [loaded, setData] = useState<Data | null>(null)
  const [here, setHere] = useState<{ lat: number; lng: number } | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [waking, setWaking] = useState(false)
  const hasData = useRef(false)
  const [busy, setBusy] = useState(false)
  const [draft, setDraftState] = useState<Draft>(DEFAULT_DRAFT)
  const [photo, setPhoto] = useState<string | null>(null)
  const [selected, setSelected] = useState<string[]>([])
  const [error, setError] = useState<Key | null>(null)
  const errorTimer = useRef<number | undefined>(undefined)
  const latest = useRef(0)
  const acting = useRef(false)

  const showError = useCallback((e: unknown) => {
    setError(errorKey(e))
    window.clearTimeout(errorTimer.current)
    errorTimer.current = window.setTimeout(() => setError(null), 3000)
  }, [])
  useEffect(() => () => window.clearTimeout(errorTimer.current), [])

  const load = useCallback(async (as: Role) => {
    const n = ++latest.current
    const giveUp = Date.now() + WAKE_MS
    setLoadError(false)
    while (n === latest.current) try {
      const [feed, mine, pickups, impact] = await Promise.all([api.feed(as), api.myPosts(as), api.pickups(as), api.impact(as)])
      if (n !== latest.current) return // a newer load, maybe for the other role, has started
      hasData.current = true
      setData({ feed, mine, pickups, impact })
      setLoadError(false)
      setWaking(false)
      return
    } catch (e) {
      if (n !== latest.current) return
      const retry = !hasData.current && e instanceof ApiError && (e.code === 'NETWORK' || e.code === 'UNKNOWN') && Date.now() < giveUp
      setWaking(retry)
      if (!retry) {
        setLoadError(true)
        return
      }
      await new Promise((r) => setTimeout(r, RETRY_MS))
    }
  }, [])

  useEffect(() => {
    void load(role)
    // what the other role did shows up when the user comes back to the app
    const onFocus = () => void load(role)
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [load, role])

  const setRole = useCallback((r: Role) => {
    setRoleState(r)
    try {
      localStorage.setItem(ROLE_KEY, r)
    } catch {
      /* ignore */
    }
  }, [])

  const act = useCallback(
    async (as: Role, change: () => Promise<unknown>) => {
      if (acting.current) return false // a double tap
      acting.current = true
      setBusy(true)
      let ok = true
      try {
        await change()
      } catch (e) {
        showError(e)
        ok = false
      }
      await load(as)
      setRole(as)
      acting.current = false
      setBusy(false)
      return ok
    },
    [load, setRole, showError],
  )

  const toggleFav = useCallback(
    (post: Post) => {
      api.favorite(role, post.id, !post.saved).then((next) => {
        const swap = (p: Post) => (p.id === next.id ? next : p)
        setData((d) => d && { ...d, feed: d.feed.map(swap), mine: d.mine.map(swap), pickups: d.pickups.map((p) => ({ ...p, post: swap(p.post) })) })
      }, showError)
    },
    [role, showError],
  )

  // the server measures from the sample position; with a real one, measure here
  const data = useMemo(() => {
    if (!loaded || !here) return loaded
    const from = (p: Post): Post => ({ ...p, distM: distanceM(here, p) })
    return { ...loaded, feed: loaded.feed.map(from), mine: loaded.mine.map(from), pickups: loaded.pickups.map((p) => ({ ...p, post: from(p.post) })) }
  }, [loaded, here])

  const locate = useCallback(
    () =>
      new Promise<Key | null>((resolve) => {
        if (!navigator.geolocation) return resolve('loc.off')
        navigator.geolocation.getCurrentPosition(
          ({ coords }) => {
            // posts are all in Da Nang: from elsewhere, distances would be meaningless
            if (!inArea(coords.latitude, coords.longitude)) return resolve('loc.outside')
            setHere({ lat: coords.latitude, lng: coords.longitude })
            resolve(null)
          },
          () => resolve('loc.off'),
          { timeout: 10_000, maximumAge: 60_000 },
        )
      }),
    [],
  )

  const setDraft = useCallback((d: Partial<Draft>) => setDraftState((x) => ({ ...x, ...d })), [])
  const startDraft = useCallback((d: Draft | null) => setDraftState(d ?? DEFAULT_DRAFT), [])

  const getPost = useCallback(
    (id: string) => data?.mine.find((p) => p.id === id) ?? data?.pickups.find((p) => p.postId === id)?.post ?? data?.feed.find((p) => p.id === id),
    [data],
  )

  const resetDemo = useCallback(() => {
    api.reset().then(() => {
      try {
        localStorage.removeItem(ROLE_KEY)
      } catch {
        /* ignore */
      }
      window.location.hash = '#/'
      window.location.reload()
    }, showError)
  }, [showError])

  const routeStops = useMemo(
    () =>
      (data?.pickups ?? [])
        .filter((p) => p.status !== 'waiting' && p.finalKg === undefined && p.date <= today())
        .map((p) => ({ post: p.post, time: p.time, kg: p.kg ?? p.post.kg, done: p.status === 'completed' })),
    [data],
  )

  const value: Store = {
    role,
    setRole,
    data,
    loadError,
    waking,
    reload: () => void load(role),
    getPost,
    act,
    busy,
    toggleFav,
    draft,
    setDraft,
    startDraft,
    photo,
    setPhoto,
    selected,
    setSelected,
    routeStops,
    routeKm: round1(routeStops.length * 1.35),
    routeMin: Math.max(0, routeStops.length * 9 - 1),
    me: here ?? ME,
    locate,
    error,
    showError,
    resetDemo,
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useStore must be used inside StoreProvider')
  return v
}

/** For screens inside <NeedsData>, where the first load has finished. */
export function useData(): Data {
  const { data } = useStore()
  if (!data) throw new Error('useData must be used inside NeedsData')
  return data
}
