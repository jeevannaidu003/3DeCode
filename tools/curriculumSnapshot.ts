import { CATEGORIES, lessonId } from '../src/curriculum/registry'

/** Category ids, titles and lesson ids exactly as the app derives them. */
export const snapshot = () => CATEGORIES.map((c) => ({ id: c.id, title: c.title, lessons: c.lessons.map((t) => lessonId(c.id, t)) }))
