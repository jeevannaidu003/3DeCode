import type { Db } from '../db.js'
import { json } from '../http.js'
import { authenticate } from '../security.js'
import { CATEGORIES, CURRICULUM_VERSION, LESSON_SET, TOTAL_LESSONS } from '../curriculum.js'

const pct = (done: number, total: number) => (total === 0 ? 0 : Math.round((done / total) * 1000) / 10)

/**
 * Learning statistics, computed from the stored progress and the official curriculum.
 * A lesson counts only when its row says completion_status = 'completed' AND its id is a lesson of the current
 * curriculum. Started, visited or bookmarked lessons never count, and neither does an id that is not in the curriculum.
 */
export async function computeStats(db: Db, userId: number) {
  const rows = await db.query<{ lesson_id: string }>(`SELECT lesson_id FROM user_progress WHERE user_id = $1 AND completion_status = 'completed'`, [userId])
  const done = new Set(rows.map((r) => r.lesson_id).filter((id) => LESSON_SET.has(id)))
  const categories = CATEGORIES.map((c) => {
    const completed = c.lessons.filter((id) => done.has(id)).length
    return { id: c.id, title: c.title, total: c.lessons.length, completed, remaining: c.lessons.length - completed, percentage: pct(completed, c.lessons.length), complete: c.lessons.length > 0 && completed === c.lessons.length }
  })
  const completed = done.size
  return {
    curriculumVersion: CURRICULUM_VERSION,
    totalLessons: TOTAL_LESSONS,
    completedLessons: completed,
    remainingLessons: TOTAL_LESSONS - completed,
    percentage: pct(completed, TOTAL_LESSONS),
    totalCategories: categories.length,
    completedCategories: categories.filter((c) => c.complete).length,
    status: completed === 0 ? 'not_started' : completed === TOTAL_LESSONS ? 'completed' : 'in_progress',
    categories,
  }
}

export async function stats(db: Db, req: Request) {
  const a = await authenticate(db, req)
  return json(200, await computeStats(db, a.userId))
}
