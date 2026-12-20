import { describe, expect, it } from 'vitest'
import { co2Of, FACTOR } from '../data'
import { round1, round2, splitByEstimate } from '../logic'

describe('splitByEstimate', () => {
  it('splits the scale weight in proportion to each estimate', () => {
    const r = splitByEstimate(4, [{ kg: 1 }, { kg: 3 }])
    expect(r.map((x) => x.finalKg)).toEqual([1, 3])
  })

  it('keeps the total close to the scale weight after rounding', () => {
    const r = splitByEstimate(4.1, [{ kg: 0.4 }, { kg: 3.2 }, { kg: 5 }])
    const total = r.reduce((s, x) => s + x.finalKg, 0)
    expect(Math.abs(total - 4.1)).toBeLessThan(0.02)
  })

  it('rounds to 2 decimals', () => {
    const r = splitByEstimate(1, [{ kg: 1 }, { kg: 1 }, { kg: 1 }])
    expect(r.every((x) => x.finalKg === 0.33)).toBe(true)
  })

  it('does not divide by zero when there are no estimates', () => {
    expect(splitByEstimate(2, [])).toEqual([])
    expect(splitByEstimate(2, [{ kg: 0 }])[0].finalKg).toBe(0)
  })

  it('keeps the other fields of each stop', () => {
    const r = splitByEstimate(2, [{ kg: 1, id: 'a' }])
    expect(r[0].id).toBe('a')
  })
})

describe('rounding and CO2e', () => {
  it('rounds to 1 and 2 decimals', () => {
    expect(round1(1.26)).toBe(1.3)
    expect(round2(1.256)).toBe(1.26)
  })

  it('multiplies weight by the material factor', () => {
    expect(co2Of('pet', 2)).toBeCloseTo(2 * FACTOR.pet)
    expect(co2Of('alu', 0.5)).toBeCloseTo(0.5 * FACTOR.alu)
  })
})
