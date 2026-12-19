import { CATEGORIES, categoryById, categoryStats, lessonById, lessonsOf } from '../curriculum'
import { hrefCategory, hrefLesson } from '../hooks/useHashRoute'
import { useProgress } from '../store/progress'
import { AppHeader } from '../components/layout/AppHeader'

export function CategoryPage({ id }: { id: string }) {
  const cat = categoryById.get(id)
  const completed = useProgress((s) => s.completed)
  if (!cat) return <NotFound what={`category "${id}"`} />
  const ls = lessonsOf(id)
  const s = categoryStats(cat)
  const at = CATEGORIES.findIndex((c) => c.id === id)
  const prev = CATEGORIES[at - 1]
  const next = CATEGORIES[at + 1]
  return (
    <div className="min-h-full bg-lab-950">
      <AppHeader crumbs={[{ label: cat.title }]} />
      <main className="mx-auto max-w-4xl px-4 py-8 space-y-6">
        <section>
          <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
            Category {at + 1} of {CATEGORIES.length} · {lessonsOf(id).filter((l) => completed[l.id]).length} of {s.total} completed
          </div>
          <h1 className="mt-1 text-2xl font-semibold text-zinc-50">{cat.title}</h1>
          <p className="mt-2 text-sm text-zinc-400 max-w-2xl leading-relaxed">{cat.blurb}</p>
        </section>
        <section className="grid md:grid-cols-2 gap-3">
          <div className="rounded-lg border border-line bg-lab-900 p-4">
            <h2 className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">You will be able to</h2>
            <ul className="mt-2 space-y-1.5 text-sm text-zinc-300 list-disc pl-4">
              {cat.goals.map((g) => (
                <li key={g}>{g}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-lg border border-line bg-lab-900 p-4">
            <h2 className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">3D simulation</h2>
            <p className="mt-2 text-sm text-zinc-300 leading-relaxed">{cat.viz}</p>
          </div>
        </section>
        <section>
          <h2 className="font-mono text-[11px] uppercase tracking-wider text-zinc-500 mb-2">Lessons</h2>
          <ol className="rounded-lg border border-line bg-lab-900 divide-y divide-line/50 list-none p-0 m-0">
            {ls.map((l) => {
              const row = (
                <>
                  <span className="w-7 shrink-0 font-mono text-xs text-zinc-600 tabular-nums">{l.n}</span>
                  <span className={`flex-1 min-w-0 text-sm ${l.status === 'live' ? 'text-zinc-100' : 'text-zinc-500'}`}>{l.title}</span>
                  {l.status === 'live' ? (
                    <span className="flex items-center gap-2 shrink-0">
                      {completed[l.id] ? <span className="font-mono text-[10px] text-accent-green">✓ completed</span> : <span className="w-3 h-3 rounded-full border border-line-strong" aria-label="not completed" />}
                    </span>
                  ) : (
                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded border border-line text-zinc-600 shrink-0">Planned</span>
                  )}
                </>
              )
              return (
                <li key={l.id}>
                  {l.status === 'live' ? (
                    <a href={hrefLesson(l.id)} className="flex items-center gap-2 px-4 py-2.5 hover:bg-lab-800">
                      {row}
                    </a>
                  ) : (
                    <div className="flex items-center gap-2 px-4 py-2.5">{row}</div>
                  )}
                </li>
              )
            })}
          </ol>
        </section>
        <nav className="flex justify-between gap-3 text-sm">
          {prev ? (
            <a href={hrefCategory(prev.id)} className="text-zinc-400 hover:text-zinc-100">
              ← {prev.title}
            </a>
          ) : (
            <span />
          )}
          {next && (
            <a href={hrefCategory(next.id)} className="text-zinc-400 hover:text-zinc-100">
              {next.title} →
            </a>
          )}
        </nav>
      </main>
    </div>
  )
}

export function NotFound({ what }: { what: string }) {
  return (
    <div className="min-h-full bg-lab-950">
      <AppHeader crumbs={[{ label: 'Not found' }]} />
      <main className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-xl text-zinc-100">Nothing at {what}</h1>
        <a href="#" className="mt-4 inline-block text-brand text-sm">
          Back to the dashboard
        </a>
      </main>
    </div>
  )
}

export function PlannedPage({ id }: { id: string }) {
  const l = lessonById.get(id)!
  const cat = categoryById.get(l.categoryId)!
  return (
    <div className="min-h-full bg-lab-950">
      <AppHeader crumbs={[{ label: cat.title, href: hrefCategory(cat.id) }, { label: l.title }]} />
      <main className="mx-auto max-w-xl px-4 py-16">
        <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">Planned</div>
        <h1 className="mt-1 text-xl text-zinc-100">{l.title}</h1>
        <p className="mt-3 text-sm text-zinc-400 leading-relaxed">This lesson is in the curriculum but has not been built yet, so it has no simulation and is not counted as completed. The simulation planned for this category: {cat.viz}</p>
        <a href={hrefCategory(cat.id)} className="mt-4 inline-block text-brand text-sm">
          Back to {cat.title}
        </a>
      </main>
    </div>
  )
}
