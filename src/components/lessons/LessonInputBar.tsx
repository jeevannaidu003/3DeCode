import { useState } from 'react'
import type { InputField, InputValues, LessonDef } from '../../lessons/types'
import { parseArray } from '../../utils/parseArray'
import { parseOps } from '../../lessons/util'

const initialText = (f: InputField, v: InputValues) => {
  const x = v[f.id]
  return Array.isArray(x) ? x.join(', ') : String(x ?? '')
}

/** Renders one text box per lesson input, validates them together, and applies only valid values. */
export function LessonInputBar({ def, values, onApply }: { def: Pick<LessonDef, 'inputs' | 'presets'>; values: InputValues; onApply: (v: InputValues) => void }) {
  const [text, setText] = useState<Record<string, string>>(() => Object.fromEntries(def.inputs.map((f) => [f.id, initialText(f, values)])))
  const [error, setError] = useState<string | null>(null)

  const setAll = (v: InputValues) => setText(Object.fromEntries(def.inputs.map((f) => [f.id, initialText(f, v)])))

  const submit = () => {
    const out: InputValues = {}
    for (const f of def.inputs) {
      const raw = text[f.id] ?? ''
      if (f.kind === 'array') {
        const r = parseArray(raw)
        if (!r.ok) return setError(`${f.label}: ${r.error}`)
        if (r.values.length < f.min || r.values.length > f.max) return setError(`${f.label}: use between ${f.min} and ${f.max} values.`)
        if (f.lo !== undefined && f.hi !== undefined && r.values.some((x) => x < f.lo! || x > f.hi!)) return setError(`${f.label}: every value must be between ${f.lo} and ${f.hi}.`)
        out[f.id] = f.sorted ? r.values.slice().sort((a, b) => a - b) : r.values
      } else if (f.kind === 'number') {
        if (!/^[-+]?\d+$/.test(raw.trim())) return setError(`${f.label}: enter a whole number.`)
        const n = Number(raw)
        if (n < f.min || n > f.max) return setError(`${f.label}: use a value between ${f.min} and ${f.max}.`)
        out[f.id] = n
      } else if (f.kind === 'text') {
        const extra = (f.allow ?? '').replace(/[\\\]\^-]/g, '\\$&')
        if (!new RegExp(`^[A-Za-z0-9 ${extra}]*$`).test(raw)) return setError(`${f.label}: use letters, digits, spaces${f.allow ? ' and ' + f.allow.split('').join(' ') : ''} only.`)
        if (raw.length < f.min || raw.length > f.max) return setError(`${f.label}: use between ${f.min} and ${f.max} characters.`)
        out[f.id] = raw
      } else {
        try {
          parseOps(raw, f.allowed, f.allowed.filter((a) => a === 'push' || a === 'enqueue'))
        } catch (e) {
          return setError(e instanceof Error ? e.message : String(e))
        }
        out[f.id] = raw
      }
    }
    setError(null)
    setAll(out)
    onApply(out)
  }

  return (
    <div className="px-3 py-2 border-b border-line bg-lab-900 space-y-2">
      <form
        className="flex flex-wrap items-end gap-x-3 gap-y-2"
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        {def.inputs.map((f) => (
          <div key={f.id} className={f.kind === 'number' ? 'w-28' : f.kind === 'text' ? 'w-64' : 'flex-1 min-w-[220px]'}>
            <label htmlFor={`in-${f.id}`} className="block font-mono text-[10px] uppercase tracking-wider text-zinc-500">
              {f.label}
            </label>
            <input
              id={`in-${f.id}`}
              value={text[f.id] ?? ''}
              onChange={(e) => setText((t) => ({ ...t, [f.id]: e.target.value }))}
              spellCheck={false}
              aria-invalid={error !== null}
              placeholder={f.kind === 'ops' ? f.help : undefined}
              maxLength={f.kind === 'text' ? f.max : undefined}
              className="mt-0.5 w-full h-8 rounded-md bg-lab-800 border border-line px-2.5 font-mono text-sm text-zinc-100 placeholder:text-zinc-600"
            />
          </div>
        ))}
        <button type="submit" className="h-8 px-3 rounded-md bg-accent-cyan text-brand-on text-xs font-semibold hover:bg-accent-cyan/90">
          Load
        </button>
      </form>
      <div className="flex items-center gap-1.5 overflow-x-auto scroll-thin pb-0.5 sm:flex-wrap sm:overflow-visible">
        <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500 mr-1 shrink-0">presets</span>
        {def.presets.map((p) => (
          <button
            key={p.label}
            onClick={() => {
              setError(null)
              setAll(p.values)
              onApply(p.values)
            }}
            className="h-7 px-2.5 shrink-0 rounded border border-line bg-lab-800 text-xs text-zinc-300 hover:bg-lab-700"
          >
            {p.label}
          </button>
        ))}
      </div>
      {error && (
        <p role="alert" className="text-xs text-accent-red">
          {error}
        </p>
      )}
    </div>
  )
}
