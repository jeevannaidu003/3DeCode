import { useState } from 'react'
import { hrefCategory } from '../../hooks/useHashRoute'
import type { Stats } from './useProfileData'
import { Card, SectionTitle } from './ui'

const STATUS = {
  not_started: { label: 'Not started', note: 'Open any lesson to begin.', tone: 'text-zinc-300 border-line' },
  in_progress: { label: 'In progress', note: 'Keep going. Every completed lesson counts.', tone: 'text-brand border-brand/40' },
  completed: { label: 'Curriculum completed', note: 'Every lesson is done.', tone: 'text-accent-green border-accent-green/50' },
} as const

const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1))

function Ring({ value }: { value: number }) {
  const r = 52
  const c = 2 * Math.PI * r
  return (
    <svg viewBox="0 0 128 128" className="h-32 w-32 shrink-0 -rotate-90" role="img" aria-label={`${fmt(value)} percent complete`}>
      <circle cx="64" cy="64" r={r} fill="none" strokeWidth="11" className="stroke-lab-700" />
      <circle cx="64" cy="64" r={r} fill="none" strokeWidth="11" strokeLinecap="round" className="stroke-accent-cyan transition-[stroke-dashoffset] duration-700" strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(100, value) / 100)} />
    </svg>
  )
}

function Tile({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-md border border-line bg-lab-800 p-3">
      <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">{label}</div>
      <div className="text-2xl font-semibold text-zinc-50 tabular-nums mt-0.5">{value}</div>
      {sub && <div className="text-xs text-zinc-400 mt-0.5">{sub}</div>}
    </div>
  )
}

export function LearningOverview({ stats, stale }: { stats: Stats; stale: boolean }) {
  const [filter, setFilter] = useState<'all' | 'doing' | 'done'>('all')
  const st = STATUS[stats.status]
  const shown = stats.categories.filter((c) => (filter === 'all' ? true : filter === 'done' ? c.complete : !c.complete))
  return (
    <section aria-labelledby="learning-title" className="space-y-4">
      <SectionTitle id="learning" kicker="Learning overview" title="Your progress" note="Counted from your synced progress. Only completed lessons count, not started, visited or bookmarked ones." />
      <Card className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="relative self-center sm:self-auto">
            <Ring value={stats.percentage} />
            <div className="absolute inset-0 grid place-items-center text-center">
              <div>
                <div className="text-2xl font-semibold text-zinc-50 tabular-nums leading-none">{fmt(stats.percentage)}%</div>
                <div className="text-[10px] uppercase tracking-wider text-zinc-500 mt-1">complete</div>
              </div>
            </div>
          </div>
          <div className="flex-1 min-w-0 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${st.tone}`}>{st.label}</span>
              <span className="text-xs text-zinc-400">{st.note}</span>
              {stale && <span className="text-xs text-accent-amber">Showing the last loaded numbers.</span>}
            </div>
            <div className="h-3 rounded-full bg-lab-700 overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={stats.percentage} aria-label="Overall completion">
              <div className="h-full rounded-full bg-accent-cyan transition-[width] duration-700" style={{ width: `${stats.percentage}%` }} />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <Tile label="Total lessons" value={String(stats.totalLessons)} />
              <Tile label="Completed" value={String(stats.completedLessons)} />
              <Tile label="Remaining" value={String(stats.remainingLessons)} />
              <Tile label="Categories done" value={`${stats.completedCategories}/${stats.totalCategories}`} />
            </div>
          </div>
        </div>
      </Card>

      <Card className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-zinc-100" id="learning-title">Category progress</h3>
          <div className="flex rounded-md border border-line overflow-hidden text-xs" role="group" aria-label="Filter categories">
            {([['all', 'All'], ['doing', 'Not finished'], ['done', 'Finished']] as const).map(([k, label]) => (
              <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)} className={`h-8 px-3 ${filter === k ? 'bg-lab-700 text-zinc-50' : 'text-zinc-400 hover:text-zinc-200'}`}>
                {label}
              </button>
            ))}
          </div>
        </div>
        {shown.length === 0 ? (
          <p className="text-sm text-zinc-400">{filter === 'done' ? 'No category is finished yet.' : 'Every category is finished.'}</p>
        ) : (
          <ul className="grid gap-2 md:grid-cols-2">
            {shown.map((c) => (
              <li key={c.id}>
                <a href={hrefCategory(c.id)} className={`block rounded-md border p-3 hover:bg-lab-800 transition-theme ${c.complete ? 'border-accent-green/50 bg-accent-green/5' : 'border-line'}`}>
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-1.5 min-w-0 text-sm text-zinc-100">
                      {c.complete && (
                        <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0 text-accent-green" fill="none" stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round" aria-label="Finished">
                          <path d="m4 10.500 4 4 8-9" />
                        </svg>
                      )}
                      <span className="truncate">{c.title}</span>
                    </span>
                    <span className="text-xs tabular-nums text-zinc-400 shrink-0">{c.completed}/{c.total}</span>
                  </div>
                  <div className="mt-2 h-1.5 rounded-full bg-lab-700 overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={c.percentage} aria-label={`${c.title} completion`}>
                    <div className={`h-full rounded-full ${c.complete ? 'bg-accent-green' : 'bg-accent-cyan'}`} style={{ width: `${c.percentage}%` }} />
                  </div>
                </a>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </section>
  )
}
