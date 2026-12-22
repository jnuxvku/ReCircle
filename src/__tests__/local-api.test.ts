import { beforeEach, describe, expect, it } from 'vitest'
import { SPOTS } from '../data'
import { localApi } from '../api/local'
import type { Api } from '../api'
import { addDays, today } from '../logic'

// The same rules are tested on the server in ReCircle_BE.
let api: Api
const done = { kg: 2, scaleUsed: false, sorted: 'yes' } as const
const newPost = (door: boolean) => ({ title: 'Bottles', cat: 'recyclable' as const, material: 'pet' as const, kg: 2, qty: 5, windowIdx: 1, door, photos: [], ...SPOTS[0] })

beforeEach(() => {
  localStorage.clear()
  api = localApi()
})

describe('local backend', () => {
  it('shows a new post to the collector without the exact address', async () => {
    const { id } = await api.createPost('resident', newPost(true))
    const seen = (await api.feed('collector')).find((p) => p.id === id)
    expect(seen).toMatchObject({ owner: 'other', status: 'posted', windowIdx: 1 })
    expect(seen?.address).toBeUndefined()
  })

  it('runs a post through to recycled, for both sides', async () => {
    await api.completePickup('collector', 'p1', done)
    expect((await api.feed('collector')).some((p) => p.id === 'p1')).toBe(false)
    await api.dropoff('collector', { scaleKg: 2, postIds: ['p1'] })
    expect((await api.myPosts('resident')).find((p) => p.id === 'p1')?.status).toBe('recycled')
    expect(await api.impact('resident')).toMatchObject({ co2: 21.4, items: 33, confirmed: true })
  })

  it('does not change confirmed CO2e when a new pickup starts', async () => {
    await api.completePickup('collector', 'p1', done)
    await api.dropoff('collector', { scaleKg: 2, postIds: ['p1'] })
    await api.reserve('collector', 'p3', { date: today(), time: '18:00' })
    expect((await api.impact('collector')).co2).toBe(21.4)
  })

  it('keeps the day and refuses a second reservation', async () => {
    const date = addDays(today(), 2)
    await api.reserve('collector', 'p2', { date, time: '18:30', message: 'Hi' })
    expect((await api.pickups('collector')).find((p) => p.postId === 'p2')).toMatchObject({ date, time: '18:30', message: 'Hi' })
    await expect(api.reserve('collector', 'p2', { date, time: '18:30' })).rejects.toMatchObject({ code: 'ALREADY_RESERVED' })
  })

  it('waits for the giver on a hand-over', async () => {
    const { id } = await api.createPost('resident', newPost(false))
    await api.reserve('collector', id, { date: today(), time: '09:00' })
    await expect(api.completePickup('collector', id, done)).rejects.toMatchObject({ code: 'WRONG_STATUS' })
    await api.confirmPickup('resident', id)
    await api.completePickup('collector', id, done)
  })

  it('finds every item on the "often confusing" chips, in each language', async () => {
    const names = { en: ['Foam boxes', 'Plastic bags', 'Cups & straws', 'Crab shells', 'Coconut shells', 'Greasy paper', 'Batteries', 'Diapers & masks'], vi: ['vo dua', 'Tã & khẩu trang'], ko: ['게 껍데기'] }
    for (const [lang, list] of Object.entries(names)) for (const q of list) expect(await api.guide(q, lang as 'en'), q).toHaveLength(1)
  })

  it('remembers its state', async () => {
    await api.decideReview('r2', { correct: false, label: 'other' })
    expect(await localApi().reviews()).toMatchObject({ pending: 23, reviewed: 313 })
  })
})
