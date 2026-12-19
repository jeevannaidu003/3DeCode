import { CATEGORIES, lessonById, lessonsOf, LESSONS } from '../curriculum'
import { hrefCategory, hrefLesson } from '../hooks/useHashRoute'
import { fireOf, useProgress } from '../store/progress'
import { AppHeader } from '../components/layout/AppHeader'
import { Campfire } from '../components/dashboard/Campfire'
import { SiteFooter } from '../components/layout/SiteFooter'

const FIRE_TEXT = {
  unlit: ['Your fire is not lit', 'Open a lesson today to light it.'],
  burning: ['Fire is burning', 'You studied today. Come back tomorrow to keep it growing.'],
  waiting: ['Fire is burning low', 'Study a lesson today to keep your streak alive.'],
  out: ['Your fire went out', 'You missed a day. Study today to light it again.'],
} as const

export function Dashboard() {
  const { completed, recent, days } = useProgress()
  const playable = LESSONS.filter((l) => l.status === 'live')
  const total = playable.length
  const doneCount = playable.filter((l) => completed[l.id]).length
  const exact = total ? (doneCount / total) * 100 : 0
  const pct = exact === 0 ? 0 : exact < 10 ? Math.round(exact * 10) / 10 : Math.round(exact)
  const fire = fireOf(days)
  const last = recent.map((r) => lessonById.get(r.id)).find((l) => l && l.status === 'live')
  const next = playable.find((l) => !completed[l.id] && l.id !== last?.id) ?? playable.find((l) => !completed[l.id])
  const first = last ?? next ?? playable[0]
  const recents = recent.map((r) => lessonById.get(r.id)).filter((l) => l && l.status === 'live').slice(0, 4)
  const [fireTitle, fireNote] = FIRE_TEXT[fire.status]

  return (
    <div className="min-h-full bg-lab-950">
      <AppHeader crumbs={[]} />
      <main className="mx-auto max-w-6xl px-4 py-8 space-y-8">
        <section>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-50">From Python basics to advanced DSA, in 3D</h1>
          <p className="mt-2 max-w-2xl text-sm text-zinc-400 leading-relaxed">
            Every lesson is a Python program you can step through line by line while a 3D model shows the data structure changing. Work through {CATEGORIES.length} categories and press Mark as completed at the end of each lesson to fill your progress bar.
          </p>
        </section>

        <section className="rounded-lg border border-line bg-lab-900 p-5 flex items-center gap-5" aria-label="Your progress">
          <div className="flex-1 min-w-0">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">Your progress</h2>
              <span className="font-mono text-2xl text-zinc-50 tabular-nums">{pct}%</span>
            </div>
            <div className="mt-3 h-3 rounded-full bg-lab-700 overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(exact)} aria-label="Lessons completed">
              <div className="h-full rounded-full bg-gradient-to-r from-accent-cyan to-accent-cyan transition-all duration-700" style={{ width: `${exact}%` }} />
            </div>
            <p className="mt-2 text-sm text-zinc-400">
              <span className="text-zinc-100 tabular-nums">{doneCount}</span> of <span className="tabular-nums">{total}</span> lessons completed
            </p>
            <a href={hrefLesson(first.id)} className="mt-4 inline-flex h-9 px-4 items-center rounded-md bg-accent-cyan text-brand-on text-sm font-medium hover:brightness-110">
              {last ? 'Continue learning' : 'Start learning'}
            </a>
          </div>
          <div className="shrink-0 w-24 text-center" title={`${fireTitle}. ${fireNote}`}>
            <Campfire status={fire.status} streak={fire.streak} className="w-16" />
            <div className="font-mono text-sm text-zinc-100 tabular-nums">
              {fire.streak} <span className="text-[11px] text-zinc-500">day{fire.streak === 1 ? '' : 's'}</span>
            </div>
            <div className="text-[10px] leading-tight text-zinc-500">{fire.status === 'out' ? 'fire is out' : fire.status === 'waiting' ? 'study today' : fire.status === 'unlit' ? 'not lit' : 'streak'}</div>
          </div>
        </section>

        {last && next && (
          <section className="grid md:grid-cols-2 gap-3">
            <a href={hrefLesson(last.id)} className="rounded-lg border border-accent-cyan/30 bg-lab-900 p-4 hover:bg-lab-800">
              <div className="font-mono text-[10px] uppercase tracking-wider text-brand">Continue</div>
              <div className="mt-1 text-lg text-zinc-100">{last.title}</div>
              <div className="text-xs text-zinc-400 mt-1">{last.live?.tagline}</div>
            </a>
            <a href={hrefLesson(next.id)} className="rounded-lg border border-line bg-lab-900 p-4 hover:bg-lab-800">
              <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">Recommended next</div>
              <div className="mt-1 text-lg text-zinc-100">{next.title}</div>
              <div className="text-xs text-zinc-400 mt-1">{next.live?.tagline}</div>
            </a>
          </section>
        )}

        {recents.length > 0 && (
          <section>
            <h2 className="font-mono text-[11px] uppercase tracking-wider text-zinc-500 mb-2">Recently studied</h2>
            <div className="flex flex-wrap gap-2">
              {recents.map((l) => (
                <a key={l!.id} href={hrefLesson(l!.id)} className="h-8 px-3 inline-flex items-center rounded-md border border-line bg-lab-900 text-sm text-zinc-200 hover:bg-lab-800">
                  {l!.title}
                </a>
              ))}
            </div>
          </section>
        )}

        <section>
          <h2 className="font-mono text-[11px] uppercase tracking-wider text-zinc-500 mb-3">All categories</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {CATEGORIES.map((c, k) => {
              const ls = lessonsOf(c.id)
              const done = ls.filter((l) => completed[l.id]).length
              return (
                <a key={c.id} href={hrefCategory(c.id)} className="group rounded-lg border border-line bg-lab-900 p-4 hover:border-accent-cyan/40 hover:bg-lab-800 flex flex-col min-w-0">
                  <span className="font-mono text-[10px] text-zinc-600">{String(k + 1).padStart(2, '0')}</span>
                  <h3 className="mt-1 text-base font-medium text-zinc-100 group-hover:text-brand">{c.title}</h3>
                  <p className="mt-1 text-xs text-zinc-400 leading-relaxed flex-1">{c.blurb}</p>
                  <div className="mt-3 h-1 rounded bg-lab-700 overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={ls.length} aria-valuenow={done} aria-label={`${c.title} completed`}>
                    <div className="h-full bg-accent-green" style={{ width: `${ls.length ? (done / ls.length) * 100 : 0}%` }} />
                  </div>
                </a>
              )
            })}
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
