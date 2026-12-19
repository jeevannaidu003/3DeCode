import { useBackHandler } from '../native/backStack'
import { useMemo, useRef, useState } from 'react'
import { AppHeader } from '../components/layout/AppHeader'
import { LessonWorkbench, type Tab } from './GenericLessonPage'
import { PY_SCENES } from './PyLessonPage'
import { buildPy } from '../lessons/pyBuild'
import { buildLabLesson, fmtSpace, fmtTime, type LabAnalysis, type LabTrace } from '../lab/labCore'
import { runLab } from '../lab/runLab'
import { EXAMPLES } from '../lab/examples'

const KEY = 'dsa-lab-editor-v1'
const TABS: readonly (readonly [Tab, string])[] = [
  ['code', 'Python'],
  ['learn', 'Analysis'],
  ['complexity', 'Complexity'],
]

const loadCode = () => {
  try {
    return localStorage.getItem(KEY) ?? EXAMPLES[0].code
  } catch {
    return EXAMPLES[0].code
  }
}

interface Result {
  code: string
  raw: LabTrace
  analysis: LabAnalysis
}

export function LabPage() {
  const [code, setCode] = useState(loadCode)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<Result | null>(null)
  // Android back from the 3D view returns to the editor
  useBackHandler(result !== null, () => {
    setResult(null)
    return true
  })
  const gutter = useRef<HTMLDivElement>(null)
  const lines = code.split('\n').length

  const run = async () => {
    if (busy) return
    try {
      localStorage.setItem(KEY, code)
    } catch {
      /* not saved */
    }
    setBusy(true)
    setError('')
    try {
      const r = await runLab(code)
      if (r.raw.steps.length === 0) {
        setError(r.raw.err ?? 'Nothing ran. Write some code first.')
      } else {
        setResult({ code, raw: r.raw, analysis: r.analysis })
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  if (result) return <Visual result={result} onEdit={() => setResult(null)} />

  return (
    <div className="min-h-full bg-lab-950 flex flex-col">
      <AppHeader crumbs={[{ label: 'Lab' }]} />
      <main className="mx-auto w-full max-w-6xl px-4 py-6 grid lg:grid-cols-[1fr_17rem] gap-5">
        <section className="min-w-0">
          <h1 className="text-xl font-semibold text-zinc-50">Write Python, watch it run in 3D</h1>
          <p className="mt-1 text-sm text-zinc-400">Type any Python. It runs for real in your browser, then replays line by line with your lists, pointers and calls drawn in 3D, followed by the output and its time and space complexity.</p>
          <div className="mt-4 rounded-lg border border-line bg-lab-900 overflow-hidden flex">
            <div ref={gutter} aria-hidden="true" className="select-none overflow-hidden py-3 pl-3 pr-2 text-right font-mono text-[13px] leading-[1.6] text-zinc-600 bg-lab-900 border-r border-line/50 h-[22rem] sm:h-[26rem]">
              {Array.from({ length: Math.max(lines, 1) }, (_, k) => (
                <div key={k}>{k + 1}</div>
              ))}
            </div>
            <textarea
              id="lab-code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              onScroll={(e) => {
                if (gutter.current) gutter.current.scrollTop = e.currentTarget.scrollTop
              }}
              onKeyDown={(e) => {
                if (e.key === 'Tab') {
                  e.preventDefault()
                  const t = e.currentTarget
                  const a = t.selectionStart
                  setCode(code.slice(0, a) + '    ' + code.slice(t.selectionEnd))
                  requestAnimationFrame(() => (t.selectionStart = t.selectionEnd = a + 4))
                } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                  e.preventDefault()
                  run()
                }
              }}
              spellCheck={false}
              autoCapitalize="none"
              autoCorrect="off"
              wrap="off"
              aria-label="Python code"
              className="flex-1 min-w-0 h-[22rem] sm:h-[26rem] resize-none bg-transparent py-3 px-3 font-mono text-[13px] leading-[1.6] text-zinc-100 outline-none overflow-auto scroll-thin"
            />
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button onClick={run} disabled={busy} className="h-10 px-5 rounded-md bg-accent-cyan text-brand-on text-sm font-semibold hover:brightness-110 disabled:opacity-60">
              {busy ? 'Running...' : 'Run and visualize'}
            </button>
            <span className="text-xs text-zinc-500">Ctrl + Enter. Runs up to 1,200 steps, so keep loops short.</span>
          </div>
          {busy && <p className="mt-3 text-sm text-zinc-400">Starting Python. The first run downloads the runtime (about 10 MB); after that it is instant.</p>}
          {error && (
            <pre role="alert" className="mt-3 whitespace-pre-wrap rounded-md border border-accent-red/40 bg-accent-red/10 p-3 text-sm text-accent-red font-mono">
              {error}
            </pre>
          )}
        </section>
        <aside>
          <h2 className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">Examples</h2>
          <div className="mt-2 flex lg:flex-col flex-wrap gap-2">
            {EXAMPLES.map((ex) => (
              <button key={ex.title} onClick={() => { setCode(ex.code); setError('') }} className="h-9 px-3 rounded-md border border-line bg-lab-900 text-sm text-left text-zinc-200 hover:bg-lab-800 hover:border-accent-cyan/40">
                {ex.title}
              </button>
            ))}
          </div>
        </aside>
      </main>
    </div>
  )
}

function Visual({ result, onEdit }: { result: Result; onEdit: () => void }) {
  const { lesson, built } = useMemo(() => {
    const lesson = buildLabLesson(result.code, result.raw, result.analysis)
    return { lesson, built: buildPy(lesson, {}, result.raw) }
  }, [result])
  const { raw, analysis } = result
  const failed = raw.err
  const lastLine = raw.steps[raw.steps.length - 1]?.line

  const footer = (atEnd: boolean) => (
    <div className="shrink-0 border-t border-line bg-lab-900 px-3 py-2 grid sm:grid-cols-[1fr_auto] gap-x-6 gap-y-2 max-h-40 overflow-auto scroll-thin" aria-live="polite">
      <div className="min-w-0">
        <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">{atEnd ? 'Final output' : 'Output (appears as the code prints)'}</div>
        {atEnd ? (
          <pre className={`mt-1 whitespace-pre-wrap break-words font-mono text-[13px] ${failed ? 'text-accent-red' : 'text-zinc-100'}`}>
            {raw.stdout ? raw.stdout : failed ? '' : '(the program printed nothing)'}
            {failed ? `${raw.stdout ? '\n' : ''}${failed}${lastLine ? ` (line ${lastLine})` : ''}` : ''}
            {raw.trunc ? '\n(The run was cut off after 1,200 steps.)' : ''}
          </pre>
        ) : (
          <div className="mt-1 text-sm text-zinc-600">Jump to the last step to see what the program printed.</div>
        )}
      </div>
      <div className="flex sm:flex-col gap-x-4 gap-y-1 font-mono text-xs items-start" title="Estimated from the structure of your code">
        <span className="text-zinc-500">
          Time <span className="text-brand text-sm">{fmtTime(analysis)}</span>
        </span>
        <span className="text-zinc-500">
          Space <span className="text-brand text-sm">{fmtSpace(analysis)}</span>
        </span>
      </div>
    </div>
  )

  return (
    <LessonWorkbench
      lab
      lessonId="lab"
      title="Your code"
      tagline={lesson.tagline}
      built={built}
      Scene={PY_SCENES[lesson.scene ?? 'rail']}
      concept={lesson.concept}
      complexity={lesson.complexity}
      practice={[]}
      tabs={TABS}
      footer={footer}
      verifyPanel={null}
      inputBar={
        <div className="shrink-0 flex flex-wrap items-center gap-2 px-3 py-2 border-b border-line bg-lab-900">
          <button onClick={onEdit} className="h-8 px-3 rounded-md bg-accent-cyan text-brand-on text-xs font-semibold hover:brightness-110">
            Edit code
          </button>
          <span className="text-xs text-zinc-500">{failed ? 'Your code stopped with an error. Step through it to see where.' : 'Your code ran for real. Step through it below.'}</span>
        </div>
      }
    />
  )
}
