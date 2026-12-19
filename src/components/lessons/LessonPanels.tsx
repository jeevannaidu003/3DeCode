import { useState } from 'react'
import type { BuiltLesson, Concept, GStep, Question } from '../../lessons/types'
import { highlightPython } from '../../utils/pyHighlight'
import { compareTraced, type Comparison } from '../../engines/python/traced'
import { runTraced } from '../../engines/python/pyodideRunner'
import type { CodeLine } from '../../engines/execution/types'

/** Read-only Python listing; the highlighted line is whichever line the current step names. */
export function LessonCode({ lines, active }: { lines: CodeLine[]; active: number }) {
  return (
    <div className="h-full overflow-auto scroll-thin bg-lab-900 font-mono text-[13px] leading-[1.75] py-2" role="region" aria-label="Python source">
      {lines.map((l) => {
        const on = l.n === active
        return (
          <div key={l.n} className={`flex pr-3 border-l-2 transition-colors duration-150 ${on ? 'bg-accent-cyan/10 border-accent-cyan' : 'border-transparent'}`} aria-current={on ? 'step' : undefined}>
            <span className={`w-9 shrink-0 text-right pr-3 select-none ${on ? 'text-brand' : 'text-zinc-600'}`}>{l.n}</span>
            <pre className="m-0 whitespace-pre font-mono">{highlightPython(l.text) as React.ReactNode}{l.text === '' ? ' ' : ''}</pre>
          </div>
        )
      })}
    </div>
  )
}

const show = (v: unknown) => (v === null || v === undefined ? '—' : typeof v === 'boolean' ? (v ? 'True' : 'False') : String(v))

/** Variable inspector: every variable in the step, plus the structure as a strip. Cells flash when a value changed. */
export function LessonVars({ step, prev }: { step: GStep; prev: GStep | null }) {
  const keys = Object.keys(step.vars)
  const strip = step.strip
  return (
    <div>
      <div className="grid grid-cols-3 xl:grid-cols-4 gap-1.5">
        {keys.map((k) => {
          const v = step.vars[k]
          const changed = prev ? prev.vars[k] !== v : false
          return (
            <div key={`${k}-${changed ? step.line + ':' + String(v) : 'x'}`} className={`rounded-md border border-line bg-lab-800 px-2 py-1.5 min-w-0 ${changed ? 'flash' : ''}`}>
              <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500 truncate">{k}</div>
              <div className={`font-mono text-[15px] font-semibold truncate ${v === null || v === undefined ? 'text-zinc-600' : 'text-zinc-100'}`}>{show(v)}</div>
            </div>
          )
        })}
      </div>
      {strip && (
        <div className="mt-2 rounded-md border border-line bg-lab-800 px-2.5 py-1.5">
          <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">{strip.label}</div>
          <div className="mt-1 flex flex-wrap gap-1 font-mono text-[13px] min-h-[1.9rem]">
            {strip.cells.length === 0 && <span className="text-zinc-600">empty</span>}
            {strip.cells.map((v, p) => {
              const cls = strip.done?.includes(p)
                ? 'border-accent-green/50 text-accent-green bg-accent-green/10'
                : strip.hot?.includes(p)
                  ? 'border-accent-amber/70 text-accent-amber bg-accent-amber/10'
                  : strip.dim?.includes(p)
                    ? 'border-line/50 text-zinc-600'
                    : 'border-line text-zinc-300'
              return (
                <span key={p} className={`min-w-[2rem] text-center rounded px-1.5 py-0.5 border ${cls}`}>
                  {v}
                </span>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

export function Explain({ step }: { step: GStep }) {
  return (
    <div className="rounded-md border border-line bg-lab-800 px-3 py-2.5" aria-live="polite">
      <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
        line {step.line} · {step.op}
      </div>
      <p className="mt-1 text-sm leading-snug text-zinc-100 min-h-[2.5rem]">{step.explain}</p>
    </div>
  )
}

const CodeBlock = ({ lines }: { lines: string[] }) => (
  <pre className="mt-2 overflow-x-auto scroll-thin rounded-md border border-line bg-lab-950 p-3 font-mono text-[12.5px] leading-relaxed">
    {lines.map((l, i) => (
      <div key={i}>{highlightPython(l) as React.ReactNode}{l === '' ? ' ' : ''}</div>
    ))}
  </pre>
)

/** Concept, intuition, brute-force and optimized solutions, and a recall prompt. */
export function LearnPanel({ concept, recallHint }: { concept: Concept; recallHint: string }) {
  const [recall, setRecall] = useState('')
  const [shown, setShown] = useState(false)
  return (
    <div className="h-full overflow-auto scroll-thin p-3 space-y-4 text-sm">
      {concept.sections.map((s) => (
        <section key={s.title}>
          <h3 className="font-mono text-[11px] uppercase tracking-wider text-brand">{s.title}</h3>
          {s.body.map((p, i) => (
            <p key={i} className="mt-1.5 leading-relaxed text-zinc-300">
              {p}
            </p>
          ))}
        </section>
      ))}
      {concept.approaches?.map((a) => (
        <section key={a.name}>
          <h3 className="font-mono text-[11px] uppercase tracking-wider text-accent-amber">{a.name}</h3>
          <CodeBlock lines={a.code} />
          <p className="mt-1.5 text-xs text-zinc-400">
            <span className="font-mono text-zinc-200">{a.complexity}</span>. {a.note}
          </p>
        </section>
      ))}
      <section className="rounded-md border border-line bg-lab-800 p-3">
        <h3 className="font-mono text-[11px] uppercase tracking-wider text-accent-violet">Memory recall</h3>
        <p className="mt-1.5 text-xs text-zinc-400">Without scrolling up, explain this in your own words: {recallHint}</p>
        <label htmlFor="recall" className="sr-only">
          Your explanation
        </label>
        <textarea
          id="recall"
          value={recall}
          onChange={(e) => setRecall(e.target.value)}
          rows={3}
          className="mt-2 w-full rounded-md bg-lab-950 border border-line p-2 text-sm text-zinc-100 placeholder:text-zinc-600"
          placeholder="Write it here. Nothing is saved or graded."
        />
        <button onClick={() => setShown((v) => !v)} className="mt-2 h-8 px-3 rounded-md border border-line bg-lab-700 text-xs text-zinc-200 hover:bg-lab-600">
          {shown ? 'Hide' : 'Compare with the lesson'}
        </button>
        {shown && <p className="mt-2 text-xs leading-relaxed text-zinc-300">{concept.sections[0].body[0]}</p>}
      </section>
    </div>
  )
}

const LEVEL = { Easy: 'text-accent-green border-accent-green/40', Medium: 'text-accent-amber border-accent-amber/40', Hard: 'text-accent-red border-accent-red/40' }

function QuestionCard({ q, n }: { q: Question; n: number }) {
  const [hint, setHint] = useState(false)
  const [ans, setAns] = useState(false)
  const id = `q${n}`
  return (
    <li className="rounded-md border border-line bg-lab-800 p-3">
      <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider">
        <span className={`px-1.5 py-0.5 rounded border ${LEVEL[q.level]}`}>{q.level}</span>
        <span className="text-zinc-500">{q.kind}</span>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-zinc-100 whitespace-pre-wrap">{q.prompt}</p>
      <div className="mt-2 flex gap-2">
        <button onClick={() => setHint((v) => !v)} aria-expanded={hint} aria-controls={`${id}-hint`} className="h-7 px-2.5 rounded border border-line bg-lab-700 text-xs text-zinc-200 hover:bg-lab-600">
          {hint ? 'Hide hint' : 'Hint'}
        </button>
        <button onClick={() => setAns((v) => !v)} aria-expanded={ans} aria-controls={`${id}-ans`} className="h-7 px-2.5 rounded border border-line bg-lab-700 text-xs text-zinc-200 hover:bg-lab-600">
          {ans ? 'Hide solution' : 'Show solution'}
        </button>
      </div>
      {hint && (
        <p id={`${id}-hint`} className="mt-2 text-xs text-accent-amber">
          Hint: {q.hint}
        </p>
      )}
      {ans && (
        <pre id={`${id}-ans`} className="mt-2 overflow-x-auto scroll-thin rounded-md bg-lab-950 border border-line p-2.5 font-mono text-xs leading-relaxed text-zinc-200 whitespace-pre-wrap">
          {q.answer}
        </pre>
      )}
    </li>
  )
}

export function PracticePanel({ practice }: { practice: Question[] }) {
  return (
    <div className="h-full overflow-auto scroll-thin p-3">
      <p className="text-xs text-zinc-400 mb-3">Try each question on paper or in your own editor first. Hints and solutions stay hidden until you open them.</p>
      <ol className="space-y-3 list-none p-0 m-0">
        {practice.map((q, i) => (
          <QuestionCard key={i} q={q} n={i} />
        ))}
      </ol>
    </div>
  )
}

export function LessonComplexity({ rows, notes, stats }: { rows: [string, string, string][]; notes: string[]; stats: BuiltLesson['stats'] }) {
  return (
    <div className="h-full overflow-auto scroll-thin p-3 space-y-3 text-sm">
      <table className="w-full text-left">
        <tbody>
          {rows.map(([k, v, d]) => (
            <tr key={k} className="border-b border-line/50 align-top">
              <td className="py-1 pr-2 text-xs text-zinc-400 whitespace-nowrap">{k}</td>
              <td className="py-1 pr-2 font-mono font-semibold text-brand whitespace-nowrap">{v}</td>
              <td className="py-1 text-xs text-zinc-400">{d}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div>
        <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500 mb-1.5">Measured on this run</div>
        <dl className="grid grid-cols-2 gap-1.5">
          {stats.map((s) => (
            <div key={s.label} className="rounded-md border border-line bg-lab-800 px-2.5 py-1.5">
              <dt className="text-[11px] text-zinc-400">{s.label}</dt>
              <dd className="font-mono text-sm font-semibold text-zinc-100">{s.value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <ul className="text-xs text-zinc-400 space-y-1 list-disc pl-4">
        {notes.map((n) => (
          <li key={n}>{n}</li>
        ))}
      </ul>
    </div>
  )
}

type VState = { kind: 'idle' } | { kind: 'loading' } | { kind: 'error'; message: string } | { kind: 'done'; version: string; cmp: Comparison }

/** Runs the displayed source in real CPython and compares its line-execution counts with the trace. */
export function LessonVerify({ built }: { built: BuiltLesson }) {
  const [st, setSt] = useState<VState>({ kind: 'idle' })
  const run = async () => {
    setSt({ kind: 'loading' })
    try {
      const r = await runTraced(built.verify)
      setSt({ kind: 'done', version: r.version, cmp: compareTraced(built.verify, built.steps, r) })
    } catch (e) {
      setSt({ kind: 'error', message: e instanceof Error ? e.message : String(e) })
    }
  }
  return (
    <div className="h-full overflow-auto scroll-thin p-3 text-sm space-y-3">
      <p className="text-xs text-zinc-400 leading-relaxed">
        The 3D scene replays a trace produced by this app's simulation engine. It is an educational simulation, not a debugger. This check runs the displayed Python in a real interpreter (Pyodide) and compares how many times each line executed with the trace.
      </p>
      <button onClick={run} disabled={st.kind === 'loading'} className="h-9 px-4 rounded-md bg-accent-cyan text-brand-on text-sm font-medium hover:bg-accent-cyan/90 disabled:opacity-50">
        {st.kind === 'loading' ? 'Running...' : 'Run in real Python'}
      </button>
      {st.kind === 'loading' && <p className="text-xs text-zinc-400">Loading the Python runtime on first use (about 10 MB)...</p>}
      {st.kind === 'error' && (
        <p className="text-xs text-accent-red font-mono whitespace-pre-wrap" role="alert">
          Python did not run: {st.message}
        </p>
      )}
      {st.kind === 'done' && (
        <div className="rounded-md border border-line bg-lab-800 p-3 font-mono text-xs space-y-1">
          <div className="text-zinc-400">Executed by CPython {st.version} (Pyodide) in this browser</div>
          <div className="grid grid-cols-[1fr_auto_auto] gap-x-4 text-zinc-500">
            <span>check</span>
            <span>python</span>
            <span>trace</span>
          </div>
          {st.cmp.rows.map((r) => (
            <div key={r.label} className={`grid grid-cols-[1fr_auto_auto] gap-x-4 ${r.ok ? 'text-zinc-300' : 'text-accent-red'}`}>
              <span>{r.label}</span>
              <span>{r.python}</span>
              <span>{r.trace}</span>
            </div>
          ))}
          <div className={st.cmp.ok ? 'pt-1 text-accent-green' : 'pt-1 text-accent-red'}>{st.cmp.ok ? 'Trace matches real Python execution.' : 'Mismatch between trace and Python.'}</div>
        </div>
      )}
    </div>
  )
}
