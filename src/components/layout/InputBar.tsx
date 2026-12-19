import { useState } from 'react'
import { PRESETS, useLab } from '../../store/lab'
import { parseArray } from '../../utils/parseArray'

export function InputBar() {
  const input = useLab((s) => s.input)
  const order = useLab((s) => s.order)
  const apply = useLab((s) => s.apply)
  const setOrder = useLab((s) => s.setOrder)
  const [text, setText] = useState(input.join(', '))
  const [error, setError] = useState<string | null>(null)

  const submit = () => {
    const r = parseArray(text)
    if (!r.ok) return setError(r.error)
    setError(null)
    apply(r.values)
  }

  return (
    <div className="px-3 py-2 border-b border-line bg-lab-900 flex flex-wrap items-center gap-x-3 gap-y-2">
      <form
        className="flex items-center gap-2 flex-1 min-w-[240px]"
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <label htmlFor="arr-input" className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
          array
        </label>
        <input
          id="arr-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          spellCheck={false}
          aria-invalid={error !== null}
          aria-describedby={error ? 'arr-error' : undefined}
          placeholder="e.g. 64, 34, 25, 12"
          className="flex-1 min-w-0 h-8 rounded-md bg-lab-800 border border-line px-2.5 font-mono text-sm text-zinc-100 placeholder:text-zinc-600"
        />
        <button type="submit" className="h-8 px-3 rounded-md bg-accent-cyan text-brand-on text-xs font-semibold hover:bg-accent-cyan/90">
          Load
        </button>
      </form>

      <div className="flex items-center gap-1.5" role="group" aria-label="Sort order">
        {(['asc', 'desc'] as const).map((o) => (
          <button
            key={o}
            onClick={() => setOrder(o)}
            aria-pressed={order === o}
            className={`h-8 px-3 rounded-md border text-xs font-medium transition-colors ${
              order === o ? 'bg-accent-cyan/15 border-accent-cyan text-brand' : 'bg-lab-800 border-line text-zinc-300 hover:bg-lab-700'
            }`}
          >
            {o === 'asc' ? 'Ascending' : 'Descending'}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-1.5 w-full overflow-x-auto scroll-thin pb-0.5 sm:flex-wrap sm:overflow-visible">
        <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500 mr-1 shrink-0">presets</span>
        {PRESETS.map((p) => (
          <button
            key={p.label}
            onClick={() => {
              const v = p.make()
              setText(v.join(', '))
              setError(null)
              apply(v)
            }}
            className="h-7 px-2.5 shrink-0 rounded border border-line bg-lab-800 text-xs text-zinc-300 hover:bg-lab-700"
          >
            {p.label}
          </button>
        ))}
        {error && (
          <span id="arr-error" role="alert" className="ml-2 text-xs text-accent-red">
            {error}
          </span>
        )}
      </div>
    </div>
  )
}
