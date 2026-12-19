import { createHash } from 'node:crypto'
import { CURRICULUM_SNAPSHOT } from './curriculum.generated.js'

/** The official curriculum, as the server sees it. Lesson ids are the single source of truth for completion and certificates. */
export const COURSE_TITLE = 'DATA STRUCTURES AND ALGORITHMS USING PYTHON'

export const CATEGORIES = CURRICULUM_SNAPSHOT
export const LESSON_IDS: string[] = CATEGORIES.flatMap((c) => c.lessons)
export const LESSON_SET = new Set(LESSON_IDS)
export const TOTAL_LESSONS = LESSON_IDS.length

/** Changes whenever a lesson is added, removed or renamed. A certificate is issued once per user per version. */
export const CURRICULUM_VERSION = 'dsa-py-' + createHash('sha256').update([...LESSON_IDS].sort().join('\n')).digest('hex').slice(0, 8)
