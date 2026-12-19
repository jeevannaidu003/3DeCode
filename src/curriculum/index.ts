import { CATEGORIES, lessonId, type CategoryDef } from './registry'
import { LIVE_LESSONS, type LiveLesson } from './implemented'

export type Status = 'live' | 'planned'

export interface LessonEntry {
  id: string
  categoryId: string
  title: string
  /** 1-based position inside its category. */
  n: number
  status: Status
  live?: LiveLesson
}

const liveById = new Map(LIVE_LESSONS.map((l) => [l.id, l]))

export const LESSONS: LessonEntry[] = CATEGORIES.flatMap((c) =>
  c.lessons.map((title, k): LessonEntry => {
    const id = lessonId(c.id, title)
    const live = liveById.get(id)
    return { id, categoryId: c.id, title, n: k + 1, status: live ? 'live' : 'planned', live }
  }),
)

export const lessonById = new Map(LESSONS.map((l) => [l.id, l]))
export const categoryById = new Map(CATEGORIES.map((c) => [c.id, c]))
export const lessonsOf = (categoryId: string) => LESSONS.filter((l) => l.categoryId === categoryId)

/** Every live lesson must correspond to a registry entry; otherwise it would be unreachable. */
export function orphanLiveLessons(): string[] {
  return LIVE_LESSONS.filter((l) => !lessonById.has(l.id)).map((l) => l.id)
}

export const TOTALS = {
  categories: CATEGORIES.length,
  lessons: LESSONS.length,
  live: LESSONS.filter((l) => l.status === 'live').length,
}

export function categoryStats(c: CategoryDef) {
  const ls = lessonsOf(c.id)
  return { total: ls.length, live: ls.filter((l) => l.status === 'live').length }
}

export { CATEGORIES }
export type { CategoryDef }
