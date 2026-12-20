import { describe, expect, it } from 'vitest'
import en from '../i18n/en'
import ko from '../i18n/ko'
import vi from '../i18n/vi'

const keys = Object.keys(en)
const vars = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(',')

describe.each([
  ['vi', vi],
  ['ko', ko],
])('%s translations', (_name, dict) => {
  it('has the same keys as English', () => {
    expect(Object.keys(dict).sort()).toEqual([...keys].sort())
  })

  it('has no empty strings', () => {
    expect(keys.filter((k) => !(dict as Record<string, string>)[k].trim())).toEqual([])
  })

  it('uses the same {placeholders} as English', () => {
    const bad = keys.filter((k) => vars((dict as Record<string, string>)[k]) !== vars((en as Record<string, string>)[k]))
    expect(bad).toEqual([])
  })
})
