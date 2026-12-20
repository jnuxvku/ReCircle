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
