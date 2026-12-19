import { useBackHandler } from '../native/backStack'
import { useEffect, useState } from 'react'
import { CodePanel } from '../components/editor/CodePanel'
import { PyRunPanel } from '../components/editor/PyRunPanel'
import { Controls } from '../components/controls/Controls'
import { InputBar } from '../components/layout/InputBar'
import { SceneHud } from '../components/layout/SceneHud'
import { AppHeader } from '../components/layout/AppHeader'
import { ComplexityPanel } from '../components/progress/ComplexityPanel'
import { VariablesPanel } from '../components/progress/VariablesPanel'
import { LabScene } from '../components/visualization/LabScene'
import { LearnPanel, PracticePanel } from '../components/lessons/LessonPanels'
import { usePlayer } from '../engines/execution/player'
import { useLab } from '../store/lab'
import { useProgress } from '../store/progress'
import { bubbleConcept, bubblePractice, BUBBLE_ID, BUBBLE_TAGLINE } from '../lessons/bubbleSort'
import { hrefCategory } from '../hooks/useHashRoute'

const TABS = [
  ['code', 'Python'],
  ['learn', 'Learn'],
  ['practice', 'Practice'],
  ['complexity', 'Complexity'],
  ['run', 'Run'],
] as const
type Tab = (typeof TABS)[number][0]

function Explanation() {
  const trace = useLab((s) => s.trace)
  const index = usePlayer((s) => s.index)
  const step = trace.steps[Math.min(index, trace.steps.length - 1)]
  return (
    <div className="rounded-md border border-line bg-lab-800 px-3 py-2.5" aria-live="polite">
      <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
        line {step.line} · {step.op}
      </div>
      <p className="mt-1 text-sm leading-snug text-zinc-100 min-h-[2.5rem]">{step.explain}</p>
    </div>
  )
}

export function BubbleLessonPage() {
  const [tab, setTab] = useState<Tab>('code')
  // Android back from Learn/Practice/Complexity/Verify returns to the code tab before leaving the lesson
  useBackHandler(tab !== 'code', () => {
    setTab('code')
    return true
  })
  const visit = useProgress((s) => s.visit)
  const done = useProgress((s) => !!s.completed[BUBBLE_ID])
  const setComplete = useProgress((s) => s.setComplete)
  const order = useLab((s) => s.order)
  useEffect(() => visit(BUBBLE_ID), [visit])

  return (
    <div className="lab-page min-h-full lg:h-full flex flex-col bg-lab-950">
      <AppHeader
        crumbs={[{ label: 'Sorting Algorithms', href: hrefCategory('sorting') }, { label: `Bubble Sort (${order === 'asc' ? 'ascending' : 'descending'})` }]}
        right={
          <button
            onClick={() => setComplete(BUBBLE_ID, !done)}
            aria-pressed={done}
            className={`h-7 px-3 rounded-md border text-xs font-medium ${done ? 'border-accent-green/60 text-accent-green bg-accent-green/10' : 'border-line text-zinc-300 hover:bg-lab-700'}`}
          >
            {done ? 'Completed' : 'Mark as completed'}
          </button>
        }
      />
      <main className="lg:flex-1 lg:min-h-0 flex flex-col lg:flex-row">
        <section className="flex flex-col min-h-0 min-w-0 h-[78vh] min-h-[440px] lg:h-auto lg:basis-[65%] lg:grow-0 lg:shrink-0 border-r border-line">
          <InputBar />
          <div className="relative flex-1 min-h-0">
            <LabScene />
            <SceneHud />
          </div>
        </section>
        <aside className="flex flex-col min-w-0 lg:min-h-0 lg:flex-1 lg:basis-[35%] bg-lab-900">
          <div className="flex border-b border-line shrink-0 overflow-x-auto" role="tablist">
            {TABS.map(([id, label]) => (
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
            {tab === 'code' && <CodePanel />}
            {tab === 'learn' && <LearnPanel concept={bubbleConcept} recallHint={BUBBLE_TAGLINE} />}
            {tab === 'practice' && <PracticePanel practice={bubblePractice} />}
            {tab === 'complexity' && <ComplexityPanel />}
            {tab === 'run' && <PyRunPanel />}
          </div>
          <div className="shrink-0 border-t border-line p-3 space-y-2.5 lg:overflow-auto scroll-thin lg:max-h-[55%]">
            <VariablesPanel />
            <Explanation />
            <Controls />
          </div>
        </aside>
      </main>
    </div>
  )
}
