import { describe, expect, it } from 'vitest'
import { mergeProgress } from '../src/store/progress'
import { fromServer, toBody } from '../src/sync/engine'

const T1 = '2026-12-01T10:00:00.000Z'
const T2 = '2026-12-02T10:00:00.000Z'
const T3 = '2026-12-03T10:00:00.000Z'
const base = { completed: {}, removed: {}, recent: [], days: [], bookmarks: {}, settings: {} }

describe('client merge (same rule as the server: latest change per item wins)', () => {
  it('keeps work from both devices', () => {
    const m = mergeProgress({ ...base, completed: { a: T1 }, days: ['2026-12-01'] }, { ...base, completed: { b: T2 }, days: ['2026-12-02'] })
    expect(Object.keys(m.completed).sort()).toEqual(['a', 'b'])
    expect(m.days).toEqual(['2026-12-01', '2026-12-02'])
  })
  it('a newer un-complete beats an older completion, and the reverse', () => {
    expect(mergeProgress({ ...base, completed: { a: T1 } }, { ...base, removed: { a: T2 } }).completed.a).toBeUndefined()
    expect(mergeProgress({ ...base, completed: { a: T3 } }, { ...base, removed: { a: T2 } }).completed.a).toBe(T3)
  })
  it('stale local data cannot overwrite newer bookmarks or settings', () => {
    const m = mergeProgress({ ...base, bookmarks: { x: { at: T1, removed: true } }, settings: { theme: 'dark', updatedAt: T1 } }, { ...base, bookmarks: { x: { at: T2 } }, settings: { theme: 'light', updatedAt: T2 } })
    expect(m.bookmarks.x.removed).toBeUndefined()
    expect(m.settings.theme).toBe('light')
  })
  it('is idempotent and order independent', () => {
    const a = { ...base, completed: { a: T1 }, removed: { b: T2 } }
    const b = { ...base, completed: { b: T1 }, removed: { a: T3 } }
    expect(mergeProgress(a, b)).toEqual(mergeProgress(b, a))
    const once = mergeProgress(a, b)
    expect(mergeProgress(once, once)).toEqual(once)
  })
  it('round-trips through the sync body shape', () => {
    const local = { ...base, completed: { a: T1 }, recent: [{ id: 'a', at: T2 }], settings: { theme: 'light' as const, updatedAt: T3 } }
    const body = toBody(local)
    expect(body.visited).toEqual({ a: T2 })
    const back = fromServer({ completed: body.completed, removed: {}, visited: body.visited, days: [], bookmarks: {}, settings: { theme: 'light', updatedAt: T3 } })
    expect(back.recent).toEqual(local.recent)
    expect(back.settings).toEqual(local.settings)
  })
})
