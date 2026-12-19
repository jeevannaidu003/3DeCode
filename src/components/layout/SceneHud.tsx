import { usePlayer } from '../../engines/execution/player'
import { useLab } from '../../store/lab'

const LEGEND = [
  ['#6f7a8c', 'Unsorted'],
  ['#ffb020', 'Comparing'],
  ['#FF7A2A', 'Swapping'],
  ['#2ee59d', 'Sorted'],
]

/** Overlay readouts on the 3D view: pass, comparison, current pair, legend, caption. */
export function SceneHud() {
  const trace = useLab((s) => s.trace)
  const cmpAt = useLab((s) => s.cmpAt)
  const swapAt = useLab((s) => s.swapAt)
  const input = useLab((s) => s.input)
  const resetView = useLab((s) => s.resetView)
  const index = usePlayer((s) => s.index)

  const i = Math.min(index, trace.steps.length - 1)
  const step = trace.steps[i]
  const n = input.length
  const passes = Math.max(n - 1, 0)
  const pass = step.vars.i === null || step.vars.i === undefined ? 0 : step.vars.i + 1
  const j = step.vars.j
  const done = step.op === 'done'

  let pair = '—'
  if (j !== null && j !== undefined && (step.op === 'compare' || step.op === 'swap' || step.op === 'no-swap')) {
    pair = `arr[${j}] = ${step.state[j]}  vs  arr[${j + 1}] = ${step.state[j + 1]}`
  }

  return (
    <>
      <div className="pointer-events-none absolute left-3 top-3 space-y-1.5">
        <div className="rounded-md bg-lab-900/85 backdrop-blur border border-line px-3 py-2 font-mono text-xs">
          <div className="flex gap-4">
            <div>
              <div className="text-[10px] uppercase tracking-wider text-zinc-500">iteration</div>
              <div className="text-sm text-zinc-100 tabular-nums">{done ? 'complete' : pass === 0 ? 'not started' : `pass ${pass} of ${passes}`}</div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wider text-zinc-500">comparison</div>
              <div className="text-sm text-zinc-100 tabular-nums">#{cmpAt[i]}</div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wider text-zinc-500">swaps</div>
              <div className="text-sm text-zinc-100 tabular-nums">{swapAt[i]}</div>
            </div>
          </div>
          <div className="mt-1.5 text-accent-amber">{pair}</div>
        </div>
      </div>

      <button
        onClick={resetView}
        className="absolute right-3 top-3 h-8 px-2.5 rounded-md bg-lab-900/85 backdrop-blur border border-line text-xs text-zinc-300 hover:bg-lab-900/85"
      >
        Reset view
      </button>

      <div className="pointer-events-none absolute left-3 bottom-3 rounded-md bg-lab-900/85 backdrop-blur border border-line px-2.5 py-1.5 flex gap-3">
        {LEGEND.map(([c, l]) => (
          <span key={l} className="flex items-center gap-1.5 text-[11px] text-zinc-300">
            <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: c }} />
            {l}
          </span>
        ))}
      </div>

      <div className="pointer-events-none absolute right-3 bottom-3 hidden sm:block text-[10px] text-zinc-500 font-mono">
        drag to orbit · scroll to zoom
      </div>
    </>
  )
}
