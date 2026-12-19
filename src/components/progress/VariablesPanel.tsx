import { useRef } from 'react'
import { usePlayer } from '../../engines/execution/player'
import { useLab } from '../../store/lab'

const KEYS = ['i', 'j', 'arr[j]', 'arr[j+1]', 'swapped', 'n'] as const

function show(v: unknown): string {
  if (v === null || v === undefined) return '—'
  if (typeof v === 'boolean') return v ? 'True' : 'False'
  return String(v)
}

/** Live variable values for the current step; cells flash when a value changed since the previous step. */
export function VariablesPanel() {
  const trace = useLab((s) => s.trace)
  const index = usePlayer((s) => s.index)
  const i = Math.min(index, trace.steps.length - 1)
  const step = trace.steps[i]
  const prev = i > 0 ? trace.steps[i - 1] : null
  const flashKey = useRef(0)
  flashKey.current++

  return (
    <div>
      <div className="grid grid-cols-3 xl:grid-cols-6 gap-1.5">
        {KEYS.map((k) => {
          const v = step.vars[k]
          const changed = prev ? prev.vars[k] !== v : false
          return (
            <div key={`${k}-${changed ? flashKey.current : 'x'}`} className={`rounded-md border border-line bg-lab-800 px-2 py-1.5 min-w-0 ${changed ? 'flash' : ''}`}>
              <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">{k}</div>
              <div
                className={`font-mono text-[15px] font-semibold ${
                  k === 'swapped' && v === true ? 'text-brand' : v === null || v === undefined ? 'text-zinc-600' : 'text-zinc-100'
                }`}
              >
                {show(v)}
              </div>
            </div>
          )
        })}
      </div>

      <div className="mt-2 rounded-md border border-line bg-lab-800 px-2.5 py-1.5">
        <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">arr</div>
        <div className="mt-1 flex flex-wrap gap-1 font-mono text-[13px]">
          {step.state.map((v, p) => {
            const sorted = p >= step.sortedFrom
            const focused = step.focus.includes(p)
            return (
              <span
                key={p}
                className={`min-w-[2rem] text-center rounded px-1.5 py-0.5 border ${
                  sorted
                    ? 'border-accent-green/50 text-accent-green bg-accent-green/10'
                    : focused
                      ? 'border-accent-amber/70 text-accent-amber bg-accent-amber/10'
                      : 'border-line text-zinc-300'
                }`}
              >
                {v}
              </span>
            )
          })}
        </div>
      </div>
    </div>
  )
}
