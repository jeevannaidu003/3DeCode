import { useMemo } from 'react'
import { bubbleSortSource } from '../../engines/algorithms/sorting/bubbleSort'
import { usePlayer } from '../../engines/execution/player'
import { useLab } from '../../store/lab'
import { highlightPython } from '../../utils/pyHighlight'

/** Read-only Python listing. The highlighted line is whatever the current trace step says it is. */
export function CodePanel() {
  const order = useLab((s) => s.order)
  const trace = useLab((s) => s.trace)
  const index = usePlayer((s) => s.index)
  const lines = useMemo(() => bubbleSortSource(order), [order])
  const active = trace.steps[Math.min(index, trace.steps.length - 1)].line

  return (
    <div className="h-full overflow-auto scroll-thin bg-lab-900 font-mono text-[13px] leading-[1.75] py-2" role="region" aria-label="Python source">
      {lines.map((l) => {
        const on = l.n === active
        return (
          <div
            key={l.n}
            className={`flex pr-3 border-l-2 transition-colors duration-150 ${
              on ? 'bg-accent-cyan/10 border-accent-cyan' : 'border-transparent'
            }`}
            aria-current={on ? 'step' : undefined}
          >
            <span className={`w-9 shrink-0 text-right pr-3 select-none ${on ? 'text-brand' : 'text-zinc-600'}`}>{l.n}</span>
            <pre className="m-0 whitespace-pre font-mono">{highlightPython(l.text)}</pre>
          </div>
        )
      })}
    </div>
  )
}
