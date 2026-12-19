import { describe, expect, it } from 'vitest'
import { CATEGORIES, LESSONS, orphanLiveLessons, TOTALS } from '../src/curriculum'
import { LIVE_LESSONS } from '../src/curriculum/implemented'

describe('curriculum registry', () => {
  it('has the 28 required categories', () => expect(CATEGORIES.length).toBe(28))
  it('has unique lesson ids and category ids', () => {
    expect(new Set(LESSONS.map((l) => l.id)).size).toBe(LESSONS.length)
    expect(new Set(CATEGORIES.map((c) => c.id)).size).toBe(CATEGORIES.length)
  })
  it('gives every category lessons, goals and a visualization', () => {
    for (const c of CATEGORIES) {
      expect(c.lessons.length, c.id).toBeGreaterThan(0)
      expect(c.goals.length, c.id).toBe(3)
      expect(c.viz.length, c.id).toBeGreaterThan(10)
    }
  })
  it('has no orphan live lessons and live count matches', () => {
    expect(orphanLiveLessons()).toEqual([])
    expect(TOTALS.live).toBe(LIVE_LESSONS.length)
  })
  it('builds every live generic lesson with defaults and presets', () => {
    for (const l of LIVE_LESSONS.filter((x) => x.kind === 'generic')) {
      const def = l.def!
      for (const v of [def.defaults, ...def.presets.map((p) => p.values)]) {
        const b = def.build(v)
        expect(b.steps.length, def.id).toBeGreaterThan(0)
        expect(b.lines.length).toBeGreaterThan(0)
        expect(def.practice.length).toBeGreaterThanOrEqual(6)
      }
    }
  })
})
