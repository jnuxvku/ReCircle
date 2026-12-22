import type { Key } from './i18n/en'
import type { Cat, Material, Post } from './data'
import { today, weekday } from './logic'

type T = (key: Key, vars?: Record<string, string | number>) => string

export const postTitle = (p: Post, t: T) => (p.titleKey ? t(p.titleKey) : (p.title ?? ''))
export const postDesc = (p: Post, t: T) => (p.descKey ? t(p.descKey) : (p.desc ?? ''))
export const agoText = (p: Post, t: T) => {
  const min = Math.floor((Date.now() - Date.parse(p.createdAt)) / 60_000)
  if (min < 1) return t('shares.new')
  if (min < 60) return t('ago.min', { n: min })
  if (min < 24 * 60) return t('ago.hour', { n: Math.floor(min / 60) })
  return t('ago.day', { n: Math.floor(min / (24 * 60)) })
}
export const distText = (m: number) => (m < 1000 ? `${m} m` : `${(m / 1000).toFixed(1)} km`)

const DAYS = ['day.sun', 'day.mon', 'day.tue', 'day.wed', 'day.thu', 'day.fri', 'day.sat'] as const
/** "Today", or "Wed 23" */
export const dayText = (day: string, t: T) => (day === today() ? t('reserve.today') : `${t(DAYS[weekday(day)])} ${Number(day.slice(8))}`)

export const materialText = (m: Material, t: T) => t(`mat.${m}`)

/** Material that fits a category the user picked by hand. */
export const materialFor = (cat: Cat, aiMaterial: Material): Material => {
  if (cat === 'food') return 'food'
  if (cat === 'recyclable') return aiMaterial === 'food' ? 'other' : aiMaterial
  return 'other'
}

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
