import { useEffect, useState } from 'react'
import { MapPin } from 'lucide-react'
import { api, type Place } from './api'
import { useI18n } from './i18n'

type Found = { q: string; places: Place[]; failed: boolean }

/** Places for the text, once typing pauses. `null` while there is nothing to show yet. */
export function usePlaces(q: string): Found | null {
  const text = q.trim()
  const [found, setFound] = useState<Found | null>(null)
  useEffect(() => {
    if (text.length < 2) return
    let current = true
    const timer = window.setTimeout(() => {
      api.places(text).then(
        (places) => current && setFound({ q: text, places, failed: false }),
        () => current && setFound({ q: text, places: [], failed: true }),
      )
    }, 400)
    return () => {
      current = false
      window.clearTimeout(timer)
    }
  }, [text])
  return found?.q === text ? found : null
}

export function PlaceList({ found, onPick }: { found: Found | null; onPick: (p: Place) => void }) {
  const { t } = useI18n()
  if (!found) return null
  return (
    <ul className="places">
      {found.places.map((p, i) => (
        <li key={i}>
          <button type="button" onClick={() => onPick(p)}>
            <MapPin size={16} />
            <span><b>{p.name}</b><small className="muted block">{p.area}</small></span>
          </button>
        </li>
      ))}
      {found.places.length === 0 && <li className="muted none">{t(found.failed ? 'error.map' : 'places.none')}</li>}
    </ul>
  )
}

export type Spot = { area: string; address: string; lat: number; lng: number }

/** Address box: a spot counts only once it is picked from the list, so it always has a position. */
export function AddressField({ label, spot, onChange }: { label: string; spot: Spot | null; onChange: (s: Spot | null) => void }) {
  const { t } = useI18n()
  const [text, setText] = useState(spot?.address ?? '')
  const found = usePlaces(spot ? '' : text)
  return (
    <div className="field address">
      <label>
        <span>{label}</span>
        <input
          value={text}
          maxLength={100}
          placeholder={t('write.spotPh')}
          autoComplete="off"
          onChange={(e) => {
            setText(e.target.value)
            onChange(null)
          }}
        />
      </label>
      {!spot && <PlaceList
        found={found}
        onPick={(p) => {
          // the map often knows the street but not the house: keep the number that was typed
          const number = /^\d+[\w/]*(?=\s)/.exec(text.trim())?.[0]
          const name = number && !/\d/.test(p.name) ? `${number} ${p.name}` : p.name
          const address = name.includes(p.area) ? name : `${name}, ${p.area}`
          setText(address)
          onChange({ area: p.area, address, lat: p.lat, lng: p.lng })
        }}
      />}
      {!spot && !found && <small className="muted">{t('write.spotPick')}</small>}
    </div>
  )
}
