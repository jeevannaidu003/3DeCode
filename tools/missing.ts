import { CATEGORIES, lessonId } from '../src/curriculum/registry'
import { LIVE_LESSONS } from '../src/curriculum/implemented'
const live = new Set(LIVE_LESSONS.map(l => l.id))
let n = 0
for (const c of CATEGORIES) { const m = c.lessons.filter(t => !live.has(lessonId(c.id, t))); n += m.length; if (m.length) console.log(c.id+': '+m.join(' | ')) }
console.log('TOTAL', n)
