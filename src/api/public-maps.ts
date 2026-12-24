import { ApiError, type LatLng, type Place, type Route } from './types'

/**
 * Place search and routes for the sample backend, straight from the public Photon and OSRM demo
 * servers. ReCircle_BE does the same (or uses its own key) and is the one to use for real traffic.
 */
const PHOTON = 'https://photon.komoot.io/api/'
const OSRM = 'https://router.project-osrm.org'
/** west, south, east, north */
const AREA = [108.0, 15.9, 108.35, 16.2]

export const inArea = (lat: number, lng: number) => lng >= AREA[0] && lat >= AREA[1] && lng <= AREA[2] && lat <= AREA[3]

async function get<T>(url: string): Promise<T> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8_000) })
    if (!res.ok) throw new Error(String(res.status))
    return (await res.json()) as T
  } catch {
    throw new ApiError('MAP_UNAVAILABLE')
  }
}

type PhotonResult = { features: { properties: { name?: string; housenumber?: string; street?: string; district?: string; city?: string }; geometry: { coordinates: [number, number] } }[] }

export async function publicPlaces(q: string): Promise<Place[]> {
  if (q.trim().length < 2) return []
  const { features } = await get<PhotonResult>(`${PHOTON}?${new URLSearchParams({ q: q.trim(), lat: '16.0605', lon: '108.212', limit: '6', lang: 'default', bbox: AREA.join(',') })}`)
  return features
    .map(({ properties: p, geometry }) => {
      const street = [p.housenumber, p.street].filter(Boolean).join(' ')
      const [lng, lat] = geometry.coordinates
      return { name: [p.name, street].filter(Boolean).join(', '), area: p.district ?? p.city ?? 'Đà Nẵng', lat, lng }
    })
    .filter((p) => p.name && inArea(p.lat, p.lng))
    // long streets come back once per section: the first is enough
    .filter((p, i, all) => all.findIndex((x) => x.name === p.name && x.area === p.area) === i)
}

export async function publicRoute(points: LatLng[], optimize: boolean): Promise<Route> {
  const path = (list: LatLng[]) => list.map(([lat, lng]) => `${lng},${lat}`).join(';')
  const order = points.map((_, i) => i)
  if (optimize && points.length > 3) {
    const trip = await get<{ waypoints: { waypoint_index: number }[] }>(`${OSRM}/trip/v1/driving/${path(points)}?source=first&destination=last&roundtrip=false&overview=false`)
    trip.waypoints.forEach((w, i) => (order[w.waypoint_index] = i))
  }
  const { routes } = await get<{ routes: { distance: number; duration: number; geometry: { coordinates: [number, number][] } }[] }>(
    `${OSRM}/route/v1/driving/${path(order.map((i) => points[i]))}?overview=full&geometries=geojson`,
  )
  const r = routes[0]
  if (!r) throw new ApiError('MAP_UNAVAILABLE')
  return { order, km: Math.round(r.distance / 100) / 10, min: Math.ceil(r.duration / 60), line: r.geometry.coordinates.map(([lng, lat]) => [lat, lng]) }
}
