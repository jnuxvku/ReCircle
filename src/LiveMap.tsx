import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

export type LatLng = [number, number]

// The sample data stores positions as x/y percentages of a 400x560 canvas.
// These bounds place that canvas over central Da Nang so the same data works on a real map.
const LAT_TOP = 16.078
const LAT_BOTTOM = 16.03
const LNG_LEFT = 108.165
const LNG_RIGHT = 108.235

export const toLatLng = (pos: { x: number; y: number }): LatLng => [
  LAT_TOP - (pos.y / 100) * (LAT_TOP - LAT_BOTTOM),
  LNG_LEFT + (pos.x / 100) * (LNG_RIGHT - LNG_LEFT),
]

const DEFAULT_BOUNDS: L.LatLngBoundsExpression = [
  [LAT_BOTTOM, LNG_LEFT],
  [LAT_TOP, LNG_RIGHT],
]

export type MapMarker = {
  id: string
  at: LatLng
  html: string
  label?: string
  onClick?: () => void
}

type Props = {
  markers?: MapMarker[]
  line?: LatLng[]
  circle?: { center: LatLng; radius: number }
  /** points to fit in view; falls back to the whole Da Nang sample area */
  fit?: LatLng[]
  interactive?: boolean
  zoom?: number
}

export function LiveMap({ markers = [], line, circle, fit, interactive = true, zoom }: Props) {
  const el = useRef<HTMLDivElement>(null)
  const map = useRef<L.Map | null>(null)
  const layer = useRef<L.LayerGroup | null>(null)
  const handlers = useRef<Record<string, (() => void) | undefined>>({})
  const fitKey = (fit ?? []).map((p) => p.join(',')).join(';')

  // create the map once
  useEffect(() => {
    if (!el.current) return
    const m = L.map(el.current, {
      zoomControl: false,
      dragging: interactive,
      touchZoom: interactive,
      scrollWheelZoom: interactive,
      doubleClickZoom: interactive,
      boxZoom: interactive,
      keyboard: interactive,
    })
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>',
    }).addTo(m)
    if (interactive && window.matchMedia('(min-width: 1024px)').matches) L.control.zoom({ position: 'bottomright' }).addTo(m)
    m.fitBounds(DEFAULT_BOUNDS, { animate: false })
    layer.current = L.layerGroup().addTo(m)
    map.current = m
    const ro = new ResizeObserver(() => m.invalidateSize())
    ro.observe(el.current)
    return () => {
      ro.disconnect()
      m.remove()
      map.current = null
      layer.current = null
    }
  }, [interactive])

  // draw markers, line and circle
  useEffect(() => {
    const g = layer.current
    if (!g) return
    g.clearLayers()
    handlers.current = {}
    if (circle) L.circle(circle.center, { radius: circle.radius, color: '#0a9a68', weight: 2, dashArray: '6 6', fillColor: '#0a9a68', fillOpacity: 0.15 }).addTo(g)
    if (line && line.length > 1) L.polyline(line, { color: '#0a9a68', weight: 5, opacity: 0.9, lineJoin: 'round', lineCap: 'round' }).addTo(g)
    markers.forEach((mk) => {
      handlers.current[mk.id] = mk.onClick
      const icon = L.divIcon({ html: mk.html, className: 'lm-icon', iconSize: [0, 0], iconAnchor: [0, 0] })
      const m = L.marker(mk.at, { icon, title: mk.label, keyboard: !!mk.onClick, interactive: !!mk.onClick })
      if (mk.onClick) m.on('click', () => handlers.current[mk.id]?.())
      m.addTo(g)
    })
  })

  // frame the view
  useEffect(() => {
    const m = map.current
    if (!m) return
    if (fit && fit.length > 1) m.fitBounds(L.latLngBounds(fit), { padding: [40, 40], animate: false, maxZoom: 15 })
    else if (fit && fit.length === 1) m.setView(fit[0], zoom ?? 15, { animate: false })
    else m.fitBounds(DEFAULT_BOUNDS, { animate: false })
  }, [fitKey, zoom])

  return <div ref={el} className="live-map" />
}
