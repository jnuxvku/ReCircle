import type { Key } from './i18n/en'
import type { Post } from './data'

type T = (key: Key, vars?: Record<string, string | number>) => string

export const postTitle = (p: Post, t: T) => (p.titleKey ? t(p.titleKey) : (p.title ?? ''))
export const postDesc = (p: Post, t: T) => (p.descKey ? t(p.descKey) : '')
export const agoText = (p: Post, t: T) => {
  if (p.ago === 'new') return t('shares.new')
  return p.ago.unit === 'min' ? t('ago.min', { n: p.ago.n }) : t('ago.hour', { n: p.ago.n })
}
export const catKey = (c: Post['cat']): Key =>
  c === 'recyclable' ? 'cat.recyclable' : c === 'food' ? 'cat.food' : c === 'hazard' ? 'cat.hazard' : 'cat.other'

/** Reads an image file and returns a downscaled JPEG data URL, so photos stay small enough to keep in the browser. */
export function fileToDataUrl(file: File, maxSide = 640): Promise<string> {
  return new Promise((resolve, reject) => {
    const rd = new FileReader()
    rd.onerror = () => reject(rd.error)
    rd.onload = () => {
      const src = typeof rd.result === 'string' ? rd.result : ''
      const img = new Image()
      img.onerror = () => resolve(src)
      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height))
        const canvas = document.createElement('canvas')
        canvas.width = Math.max(1, Math.round(img.width * scale))
        canvas.height = Math.max(1, Math.round(img.height * scale))
        const ctx = canvas.getContext('2d')
        if (!ctx) return resolve(src)
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', 0.75))
      }
      img.src = src
    }
    rd.readAsDataURL(file)
  })
}
