import type { Concept, InputField, Question } from '../types'
import type { Loc, Tone } from '../pyLesson'

export const q = (level: Question['level'], kind: Question['kind'], prompt: string, hint: string, answer: string): Question => ({ level, kind, prompt, hint, answer })

export const arr = (o: { id?: string; label?: string; min?: number; max?: number; sorted?: boolean; lo?: number; hi?: number } = {}): InputField => ({
  id: o.id ?? 'arr',
  kind: 'array',
  label: o.label ?? 'Array',
  min: o.min ?? 1,
  max: o.max ?? 10,
  sorted: o.sorted,
  lo: o.lo,
  hi: o.hi,
})
export const num = (id: string, label: string, min: number, max: number): InputField => ({ id, kind: 'number', label, min, max })
export const txt = (id: string, label: string, min: number, max: number, allow?: string): InputField => ({ id, kind: 'text', label, min, max, allow })

export const concept = (what: string[], intuition: string[], mistakes: string[], approaches?: Concept['approaches']): Concept => ({
  sections: [
    { title: 'Concept', body: what },
    { title: 'Intuition', body: intuition },
    { title: 'Common mistakes', body: mistakes },
  ],
  approaches,
})

export const ap = (name: string, code: string[], complexity: string, note: string) => ({ name, code, complexity, note })

export const cx = (rows: [string, string, string][], notes: string[] = []) => ({ rows, notes })

const ints = (loc: Loc, ...names: string[]) => names.map((n) => (typeof loc[n] === 'number' ? (loc[n] as number) : null))

/** Tint cells [from, to] on a row. */
export const span = (row: number, from: number, to: number, tone: Tone) => Array.from({ length: Math.max(0, to - from + 1) }, (_, k) => ({ row, index: from + k, tone }))

/** Cells before `idx` are settled (green): sorted prefixes, finished partitions. */
export const settledBefore = (name: string, row = 0) => (loc: Loc) => {
  const [v] = ints(loc, name)
  return v === null ? [] : span(row, 0, v - 1, 'good')
}
export { ints }

type QRow = [Question['level'], Question['kind'], string, string, string]
export const qs = (...rows: QRow[]) => rows.map((r) => q(...r))

/** Compact lesson builder: fewer lines per lesson, same PyLesson shape. */
export interface Spec extends Omit<import('../pyLesson').PyLesson, 'id' | 'concept' | 'complexity' | 'practice' | 'pointers'> {
  cat: string
  ptrs?: import('../pyLesson').PointerSpec[]
  what: string[]
  idea: string
  mistakes: string[]
  approaches?: ReturnType<typeof ap>[]
  cx: [string, string, string][]
  qs: QRow[]
}
import { lessonId } from '../../curriculum/registry'
export const mk = (s: Spec): import('../pyLesson').PyLesson => {
  const { cat, ptrs, what, idea, mistakes, approaches, cx: rows, qs: pq, ...rest } = s
  return { ...rest, id: lessonId(cat, s.title), pointers: ptrs ?? [], concept: concept(what, [idea], mistakes, approaches), complexity: cx(rows), practice: pq.map((r) => q(...r)) }
}
