import { usePlayer } from '../../engines/execution/player'
import { useLab } from '../../store/lab'

const ROWS = [
  ['Best case', 'O(n)', 'Already sorted: one pass, zero swaps, early exit.'],
  ['Average case', 'O(n²)', 'About half of all pairs are out of order.'],
  ['Worst case', 'O(n²)', 'Reverse order: every comparison swaps.'],
  ['Space', 'O(1)', 'Sorts in place with a few variables.'],
]

function Bar({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  const pct = max === 0 ? 0 : Math.min(100, (value / max) * 100)
  return (
    <div>
      <div className="flex justify-between font-mono text-[11px] text-zinc-400">
        <span>{label}</span>
        <span className="text-zinc-200 tabular-nums">{value}</span>
      </div>
      <div className="mt-1 h-2 rounded bg-lab-700 overflow-hidden">
        <div className="h-full rounded transition-[width] duration-200" style={{ width: `${pct}%`, background: color }} />
      </div>
    </div>
  )
}

/** Growth curves for best vs worst comparisons, with this run marked at its current progress. */
function Curve({ n, now }: { n: number; now: number }) {
  const W = 300
  const H = 96
  const pad = 22
  const maxN = 16
  const maxY = (maxN * (maxN - 1)) / 2
  const X = (v: number) => pad + ((v - 2) / (maxN - 2)) * (W - pad - 8)
  const Y = (v: number) => H - pad - (v / maxY) * (H - pad - 8)
  const pts = (f: (k: number) => number) =>
    Array.from({ length: maxN - 1 }, (_, k) => `${X(k + 2)},${Y(f(k + 2))}`).join(' ')
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-[320px]" role="img" aria-label="Comparisons grow linearly in the best case and quadratically in the worst case">
      <line x1={pad} y1={H - pad} x2={W - 8} y2={H - pad} stroke="rgb(var(--border-strong))" />
      <line x1={pad} y1={8} x2={pad} y2={H - pad} stroke="rgb(var(--border-strong))" />
      <polyline points={pts((k) => (k * (k - 1)) / 2)} fill="none" stroke="#ff5470" strokeWidth="2" />
      <polyline points={pts((k) => k - 1)} fill="none" stroke="#2ee59d" strokeWidth="2" />
      <circle cx={X(n)} cy={Y(Math.min(now, maxY))} r="4.5" fill="#FF7A2A" />
      <text x={W - 10} y={Y(maxY) + 10} textAnchor="end" fontSize="9" fill="#ff5470" fontFamily="monospace">worst n(n-1)/2</text>
      <text x={W - 10} y={Y(maxN - 1) - 5} textAnchor="end" fontSize="9" fill="#2ee59d" fontFamily="monospace">best n-1</text>
      <text x={pad} y={H - 6} fontSize="9" fill="rgb(var(--t-500))" fontFamily="monospace">n = 2</text>
      <text x={W - 8} y={H - 6} textAnchor="end" fontSize="9" fill="rgb(var(--t-500))" fontFamily="monospace">16</text>
    </svg>
  )
}

export function ComplexityPanel() {
  const trace = useLab((s) => s.trace)
  const cmpAt = useLab((s) => s.cmpAt)
  const swapAt = useLab((s) => s.swapAt)
  const input = useLab((s) => s.input)
  const index = usePlayer((s) => s.index)
  const n = input.length
  const i = Math.min(index, trace.steps.length - 1)
  const worst = (n * (n - 1)) / 2
  const { stats } = trace

  return (
    <div className="h-full overflow-auto scroll-thin p-3 space-y-3 text-sm">
      <table className="w-full text-left">
        <tbody>
          {ROWS.map(([k, v, d]) => (
            <tr key={k} className="border-b border-line/50 align-top">
              <td className="py-1 pr-2 text-xs text-zinc-400 whitespace-nowrap">{k}</td>
              <td className="py-1 pr-2 font-mono font-semibold text-brand whitespace-nowrap">{v}</td>
              <td className="py-1 text-xs text-zinc-400">{d}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div>
        <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500 mb-2">This run (n = {n})</div>
        <div className="space-y-2.5">
          <Bar label="Comparisons so far" value={cmpAt[i]} max={worst} color="#ffb020" />
          <Bar label="Swaps so far" value={swapAt[i]} max={worst} color="#FF7A2A" />
        </div>
        <p className="mt-2 text-xs text-zinc-400 leading-relaxed">
          Whole run: <span className="text-zinc-200 font-mono">{stats.comparisons}</span> comparisons,{' '}
          <span className="text-zinc-200 font-mono">{stats.swaps}</span> swaps, <span className="text-zinc-200 font-mono">{stats.passes}</span>{' '}
          pass{stats.passes === 1 ? '' : 'es'}. Worst case for n = {n} is <span className="font-mono text-zinc-200">{worst}</span> comparisons.
        </p>
      </div>

      <div>
        <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500 mb-1">Comparisons vs input size</div>
        <Curve n={Math.min(Math.max(n, 2), 16)} now={stats.comparisons} />
      </div>

      <ul className="text-xs text-zinc-400 space-y-1 list-disc pl-4">
        <li>Stable: equal values keep their order (strict comparison).</li>
        <li>Passes shrink the range by one: (n-1) + (n-2) + ... + 1 comparisons.</li>
        <li>The swapped flag is what makes the best case O(n).</li>
      </ul>
    </div>
  )
}
