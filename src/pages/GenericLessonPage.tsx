import { useBackHandler } from '../native/backStack'
import { useEffect, useMemo, useState } from 'react'
import type { LessonDef, InputValues } from '../lessons/types'
import { AppHeader } from '../components/layout/AppHeader'
import { LessonInputBar } from '../components/lessons/LessonInputBar'
import { Controls } from '../components/controls/Controls'
import { SceneCanvas } from '../components/visualization/SceneShell'
import { Explain, LearnPanel, LessonCode, LessonComplexity, LessonVars, LessonVerify, PracticePanel } from '../components/lessons/LessonPanels'
import { BASE_MS, usePlayer } from '../engines/execution/player'
import { useProgress } from '../store/progress'
import { categoryById, lessonById } from '../curriculum'
import { hrefCategory } from '../hooks/useHashRoute'

const TABS = [
  ['code', 'Python'],
  ['learn', 'Learn'],
  ['practice', 'Practice'],
  ['complexity', 'Complexity'],
  ['verify', 'Verify'],
] as const
export type Tab = (typeof TABS)[number][0]

import type { ComponentType, ReactNode } from 'react'
import type { BuiltLesson, Concept, Question, SceneProps } from '../lessons/types'

export interface WorkbenchProps {
  lessonId: string
  title: string
  tagline: string
  built: BuiltLesson<any>
  Scene: ComponentType<SceneProps<any>>
  elevation?: number
  concept: Concept
  complexity: { rows: [string, string, string][]; notes: string[] }
  practice: Question[]
  inputBar: ReactNode
  verifyPanel: ReactNode
  /** Shown over the 3D view, e.g. while Python is running. */
  overlay?: ReactNode
  /** The Lab: its own breadcrumb, no "Mark as completed" and no lesson progress. */
  lab?: boolean
  /** Replaces the tab list (id, label). */
  tabs?: readonly (readonly [Tab, string])[]
  /** A strip under the 3D view; receives whether the last step is showing. */
  footer?: (atEnd: boolean) => ReactNode
}

/** The shared lesson layout: 65% 3D view, 35% code, variables, explanation and controls. */
export function LessonWorkbench(p: WorkbenchProps) {
  const { built } = p
  const [tab, setTab] = useState<Tab>('code')
  // Android back from Learn/Practice/Complexity/Verify returns to the code tab before leaving the lesson
  useBackHandler(tab !== 'code', () => {
    setTab('code')
    return true
  })
  const [viewKey, setViewKey] = useState(0)
  const entry = lessonById.get(p.lessonId)
  const cat = entry ? categoryById.get(entry.categoryId) : undefined
  const visit = useProgress((s) => s.visit)
  const done = useProgress((s) => !!s.completed[p.lessonId])
  const setComplete = useProgress((s) => s.setComplete)
  const marked = useProgress((s) => !!s.bookmarks[p.lessonId] && !s.bookmarks[p.lessonId].removed)
  const toggleBookmark = useProgress((s) => s.toggleBookmark)

  useEffect(() => {
    if (!p.lab) visit(p.lessonId)
  }, [p.lessonId, p.lab, visit])
  useEffect(() => usePlayer.getState().load(built.steps.length), [built])

  const index = usePlayer((s) => s.index)
  const speed = usePlayer((s) => s.speed)
  const i = Math.min(index, built.steps.length - 1)
  const step = built.steps[i]
  const prev = i > 0 ? built.steps[i - 1] : null
  const duration = Math.min(1.2, Math.max(0.16, (BASE_MS / speed / 1000) * 0.7))
  const Scene = p.Scene
  const tabs = p.tabs ?? TABS

  return (
    <div className="lab-page min-h-full lg:h-full flex flex-col bg-lab-950">
      <AppHeader
        crumbs={p.lab ? [{ label: 'Lab', href: '#lab' }, { label: 'Visualization' }] : [{ label: cat?.title ?? 'Category', href: cat ? hrefCategory(cat.id) : undefined }, { label: p.title }]}
        right={
          p.lab ? null : <><button
            type="button"
            onClick={() => toggleBookmark(p.lessonId)}
            aria-pressed={marked}
            aria-label={marked ? 'Remove bookmark' : 'Bookmark this lesson'}
            title={marked ? 'Remove bookmark' : 'Bookmark this lesson'}
            className={`h-7 w-7 inline-flex items-center justify-center rounded-md border ${marked ? 'border-brand/60 text-brand bg-brand/10' : 'border-line text-zinc-400 hover:bg-lab-700'}`}
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill={marked ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4Z" /></svg>
          </button><button
            onClick={() => setComplete(p.lessonId, !done)}
            aria-pressed={done}
            className={`h-7 px-3 rounded-md border text-xs font-medium ${done ? 'border-accent-green/60 text-accent-green bg-accent-green/10' : 'border-line text-zinc-300 hover:bg-lab-700'}`}
          >
            {done ? 'Completed' : 'Mark as completed'}
          </button></>
        }
      />
      <main className="lg:flex-1 lg:min-h-0 flex flex-col lg:flex-row">
        <section className="flex flex-col min-h-0 min-w-0 h-[78vh] min-h-[440px] lg:h-auto lg:basis-[65%] lg:grow-0 lg:shrink-0 border-r border-line">
          {p.inputBar}
          <div className="relative flex-1 min-h-0">
            <SceneCanvas frame={built.frame} viewKey={viewKey} elevation={p.elevation}>
              <Scene view={step.view} prevView={prev ? prev.view : null} op={step.op} duration={duration} />
            </SceneCanvas>
            <div className="pointer-events-none absolute left-3 top-3 rounded-md bg-lab-900/85 backdrop-blur border border-line px-3 py-2 font-mono text-xs max-w-[70%]">
              <div className="text-[10px] uppercase tracking-wider text-zinc-500">{p.title}</div>
              <div className="mt-0.5 text-zinc-100">
                step {i + 1} of {built.steps.length} · {step.op}
              </div>
              <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5">
                {built.stats.map((s) => (
                  <span key={s.label} className="text-zinc-400">
                    {s.label} <span className="text-zinc-100 tabular-nums">{s.value}</span>
                  </span>
                ))}
              </div>
            </div>
            <div className="absolute left-3 bottom-3 flex flex-wrap gap-x-3 gap-y-1 rounded-md bg-lab-900/85 backdrop-blur border border-line px-3 py-1.5 text-[11px] text-zinc-300">
              {built.legend.map((l) => (
                <span key={l.label} className="flex items-center gap-1.5">
                  <i className="inline-block w-2.5 h-2.5 rounded-sm" style={{ background: l.color }} />
                  {l.label}
                </span>
              ))}
            </div>
            <button onClick={() => setViewKey((k) => k + 1)} className="absolute right-3 top-3 h-7 px-2.5 rounded-md bg-lab-900/85 backdrop-blur border border-line text-xs text-zinc-200 hover:bg-lab-900/85">
              Reset view
            </button>
            {p.overlay}
          </div>
          {p.footer?.(i === built.steps.length - 1)}
        </section>

        <aside className="flex flex-col min-w-0 lg:min-h-0 lg:flex-1 lg:basis-[35%] bg-lab-900">
          <div className="flex border-b border-line shrink-0 overflow-x-auto" role="tablist">
            {tabs.map(([id, label]) => (
              <button
                key={id}
                role="tab"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
                className={`flex-1 min-w-[72px] h-9 text-xs font-medium border-b-2 transition-colors ${tab === id ? 'border-accent-cyan text-zinc-100' : 'border-transparent text-zinc-500 hover:text-zinc-300'}`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="h-[320px] lg:h-auto lg:flex-1 lg:min-h-[210px] overflow-hidden">
            {tab === 'code' && <LessonCode lines={built.lines} active={step.line} />}
            {tab === 'learn' && <LearnPanel concept={p.concept} recallHint={p.tagline} />}
            {tab === 'practice' && <PracticePanel practice={p.practice} />}
            {tab === 'complexity' && <LessonComplexity rows={p.complexity.rows} notes={p.complexity.notes} stats={built.stats} />}
            {tab === 'verify' && p.verifyPanel}
          </div>
          <div className="shrink-0 border-t border-line p-3 space-y-2.5 lg:overflow-auto scroll-thin lg:max-h-[55%]">
            <LessonVars step={step} prev={prev} />
            <Explain step={step} />
            <Controls />
          </div>
        </aside>
      </main>
    </div>
  )
}

export function GenericLessonPage({ def }: { def: LessonDef }) {
  const [values, setValues] = useState<InputValues>(def.defaults)
  const built = useMemo(() => def.build(values), [def, values])
  return (
    <LessonWorkbench
      lessonId={def.id}
      title={def.title}
      tagline={def.tagline}
      built={built}
      Scene={def.Scene}
      elevation={def.elevation}
      concept={def.concept}
      complexity={def.complexity}
      practice={def.practice}
      inputBar={<LessonInputBar key={def.id} def={def} values={values} onApply={setValues} />}
      verifyPanel={<LessonVerify key={built.verify.driver + built.verify.setup} built={built} />}
    />
  )
}
