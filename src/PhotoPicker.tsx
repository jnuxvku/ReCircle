import { useRef, type ReactNode } from 'react'
import { Camera } from 'lucide-react'
import { fileToDataUrl } from './helpers'
import { useI18n } from './i18n'
import { useStore } from './store'

/** Up to `max` photos from the camera or the gallery, with small previews. */
export function PhotoPicker({ photos, onChange, max = 5, maxSide, children }: { photos: string[]; onChange: (p: string[]) => void; max?: number; maxSide?: number; children?: ReactNode }) {
  const { t } = useI18n()
  const { showError } = useStore()
  const input = useRef<HTMLInputElement>(null)
  return (
    <div className="photos">
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple={max > 1}
        hidden
        onChange={async (ev) => {
          const files = Array.from(ev.target.files ?? []).slice(0, max - photos.length)
          ev.target.value = ''
          try {
            const next = await Promise.all(files.map((f) => fileToDataUrl(f, maxSide)))
            onChange([...photos, ...next].slice(0, max))
          } catch (e) {
            showError(e)
          }
        }}
      />
      <button type="button" className="ph" onClick={() => input.current?.click()} disabled={photos.length >= max} aria-label={t('write.addPhoto')}>
        <Camera size={18} />
        <small>{photos.length}/{max}</small>
      </button>
      {photos.length === 0 && children}
      {photos.map((src, i) => (
        <span key={i} className="ph has-img">
          <img src={src} alt="" />
          <button type="button" className="ph-x" aria-label={t('write.removePhoto')} onClick={() => onChange(photos.filter((_, j) => j !== i))}>×</button>
        </span>
      ))}
    </div>
  )
}
