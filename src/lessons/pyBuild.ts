import type { BuiltLesson, GStep, InputValues, Primitive } from './types'
import type { Loc, PyLesson, PyView, Tone } from './pyLesson'
import type { RawStep, RawTrace, Snap, TraceProgram } from '../engines/python/liveTrace'

const PTR_COLORS = ['#2F8DF0', '#9b8cff', '#ffb020', '#ff7ac8']

/** Python literal setup for the lesson inputs: array -> ARR = [..], number -> K = 3, text -> S = "abc". */
export function setupFor(l: PyLesson, v: InputValues): string {
  return l.inputs
    .map((f) => {
      const x = v[f.id]
      return `${f.id.toUpperCase()} = ${f.kind === 'text' ? JSON.stringify(String(x)) : JSON.stringify(x)}`
    })
    .join('\n')
}

export const programFor = (l: PyLesson, v: InputValues): TraceProgram => ({ key: `${l.id}|${setupFor(l, v)}`, source: l.source.join('\n'), setup: setupFor(l, v), driver: l.driver })

const isObj = (s: Snap | undefined): s is Exclude<Snap, number | boolean | null | Snap[]> => typeof s === 'object' && s !== null && !Array.isArray(s)

/** Human-readable text for any snapshot. */
export function show(s: Snap | undefined): string {
  if (s === undefined) return UNKNOWN
  if (s === null) return 'None'
  if (typeof s === 'boolean') return s ? 'True' : 'False'
  if (typeof s === 'number') return String(s)
  if (Array.isArray(s)) return '[' + s.map(show).join(', ') + ']'
  if ('str' in s) return JSON.stringify(s.str).replace(/"/g, "'")
  if ('tuple' in s) return '(' + s.tuple.map(show).join(', ') + (s.tuple.length === 1 ? ',)' : ')')
  if ('dict' in s) return '{' + s.dict.map(([k, x]) => `${show(k)}: ${show(x)}`).join(', ') + '}'
  if ('set' in s) return s.set.length ? '{' + s.set.map(show).join(', ') + '}' : 'set()'
  if ('deque' in s) return 'deque([' + s.deque.map(show).join(', ') + '])'
  return s.repr
}

const cellOf = (x: Snap): string | number | null => {
  if (typeof x === 'number') return x
  if (x === null) return null
  const t = show(x)
  return t.length > 4 ? t.slice(0, 3) + '…' : t
}

/** Cells for a list or str variable, or null when the variable is not a sequence. */
export function cellsOf(s: Snap | undefined): (string | number | null)[] | null {
  if (s === undefined) return null
  if (Array.isArray(s)) return s.map(cellOf)
  if (isObj(s) && 'str' in s) return [...(s.str as string)].map((c) => (c === ' ' ? '␣' : c))
  if (isObj(s) && 'tuple' in s) return (s.tuple as Snap[]).map(cellOf)
  return null
}

const intOf = (s: Snap | undefined): number | null => (typeof s === 'number' && Number.isInteger(s) ? s : null)

/** {name} and {name[expr]} where expr is an int, a name, or name+int / name-int. */
export const UNKNOWN = '⟨?⟩'

export function fill(tpl: string, loc: Loc, ret?: Snap): string {
  return tpl.replace(/\{([A-Za-z_]\w*)(?:\[([^\]]+)\])?\}/g, (_m, name: string, idx?: string) => {
    const v = name === 'ret' ? ret : loc[name]
    if (idx === undefined) return show(v)
    const m = idx.trim().match(/^(-?\d+)$|^([A-Za-z_]\w*)\s*(?:([+-])\s*(\d+|[A-Za-z_]\w*))?$/)
    if (!m) return UNKNOWN
    let i: number | null
    if (m[1] !== undefined) i = Number(m[1])
    else {
      const base = intOf(loc[m[2]])
      const rhs = m[4] === undefined ? 0 : /^\d+$/.test(m[4]) ? Number(m[4]) : intOf(loc[m[4]])
      i = base === null || rhs === null ? null : base + (m[3] === '-' ? -1 : 1) * rhs
    }
    const c = v === undefined ? null : Array.isArray(v) ? v : isObj(v) && 'str' in v ? [...(v.str as string)] : null
    if (i === null || c === null) return UNKNOWN
    const at = i < 0 ? c.length + i : i
    if (at < 0 || at >= c.length) return UNKNOWN
    const el = c[at]
    return typeof el === 'string' ? `'${el}'` : show(el as Snap)
  })
}

function frameFor(scene: string, maxLen: number, nrows: number): BuiltLesson<PyView>['frame'] {
  if (scene === 'tree') {
    const levels = Math.max(2, Math.ceil(Math.log2(maxLen + 1)))
    return { width: Math.max(2 ** (levels - 1), 3) * 1.7 + 4, height: levels * 1.9 + 4, center: [0, levels * 0.9, 0] }
  }
  if (scene === 'bars') return { width: Math.max(maxLen, 4) * 1.3 + 5, height: 6 + (nrows - 1) * 2.6, center: [0, 1.8, (nrows - 1) * 1.3] }
  if (scene === 'hash') {
    const r = Math.max(2.4, maxLen * 0.45)
    return { width: r * 2 + 5, height: r * 2 + 4, center: [0, 0.3, 0] }
  }
  if (scene === 'frames') return { width: 13, height: 9, center: [0, 3, 0] }
  if (scene === 'stack') return { width: 10, height: Math.max(maxLen, 5) * 1.2 + 4, center: [0, Math.max(maxLen, 5) * 0.6, 0] }
  if (scene === 'queue') return { width: Math.max(maxLen, 4) * 1.5 + 6, height: 5.5, center: [0, 0.8, 0] }
  if (scene === 'chain') return { width: Math.max(maxLen, 4) * 2.1 + 4, height: 6, center: [0, 1.4, 0] }
  if (scene === 'graph') {
    const r = Math.max(2.6, maxLen * 0.5)
    return { width: r * 2 + 5, height: r * 2 + 4, center: [0, 0.4, 0] }
  }
  if (scene === 'ptree' || scene === 'trie') return { width: 15, height: 11, center: [0, 3.2, 1] }
  if (scene === 'bits') return { width: 15, height: 3.8 + nrows * 2.2, center: [0, 0.6, -(nrows - 1) * 1.45] }
  return { width: Math.max(maxLen, 4) * 1.3 + 5, height: 4.4 + (nrows - 1) * 2.6, center: [0, 0.9 - (nrows - 1) * 0.5, -(nrows - 1) * 1.3] }
}

export function buildPy(l: PyLesson, values: InputValues, raw: RawTrace): BuiltLesson<PyView> {
  const rowNames = l.rows.map((r) => r.name)
  const carried: Record<string, (string | number | null)[]> = {}
  const steps: GStep<PyView>[] = []
  let maxLen = 1
  let lineSteps = 0
  const stack: string[] = []

  for (const rs of raw.steps) {
    const loc = rs.loc
    const cellsFor = (r: { name: string; int?: boolean }) => {
      const v = loc[r.name]
      if (r.int) return typeof v === 'number' && Number.isInteger(v) ? [v] : typeof v === 'boolean' ? [v ? 1 : 0] : null
      return cellsOf(v)
    }
    for (const r of l.rows) {
      const c = cellsFor(r)
      if (c) carried[r.name] = c
    }
    const rows: PyView['rows'] = []
    const present: string[] = []
    l.rows.forEach((r) => {
      const own = cellsFor(r)
      const cells = own ?? (r.carry === false ? undefined : carried[r.name])
      if (cells) {
        rows.push({ name: r.label ?? r.name, cells, tones: {} })
        present.push(r.name)
        maxLen = Math.max(maxLen, cells.length)
      }
    })
    const rowIndex = (spec: number) => present.indexOf(l.rows[spec]?.name)
    const ptrs: PyView['ptrs'] = []
    l.pointers.forEach((p, k) => {
      const row = rowIndex(p.row ?? 0)
      let v = intOf(loc[p.name])
      if (v !== null && p.plus) {
        const w = intOf(loc[p.plus])
        v = w === null ? null : v + w
      }
      if (v !== null && p.offset) v += p.offset
      if (row < 0 || v === null) return
      const isInt = !!l.rows[p.row ?? 0]?.int
      const len = isInt ? 16 : rows[row].cells.length
      if (v < 0 || v >= len) return
      ptrs.push({ row, index: v, label: `${p.label ?? p.name} = ${v}`, color: p.color ?? PTR_COLORS[k % PTR_COLORS.length] })
      if (!isInt) rows[row].tones[v] = 'active'
    })
    let win: PyView['win'] = null
    if (l.window) {
      const row = rowIndex(l.window.row ?? 0)
      const a = intOf(loc[l.window.from])
      const b = intOf(loc[l.window.to])
      if (row >= 0 && a !== null && b !== null && a <= (l.window.exclusive ? b - 1 : b)) {
        const len = rows[row].cells.length
        const from = Math.max(a, 0)
        const to = Math.min(l.window.exclusive ? b - 1 : b, len - 1)
        if (from <= to) {
          win = { row, from, to }
          for (let k = from; k <= to; k++) if (!rows[row].tones[k]) rows[row].tones[k] = 'info'
        }
      }
    }
    if (l.marks) {
      for (const m of l.marks(loc)) {
        const row = rowIndex(m.row)
        if (row >= 0 && m.index >= 0 && m.index < rows[row].cells.length && rows[row].tones[m.index] !== 'active') rows[row].tones[m.index] = m.tone
      }
    }

    stack.length = Math.max(0, Math.min(stack.length, rs.depth))
    const args = (l.frameArgs ?? []).filter((n) => loc[n] !== undefined).map((n) => `${n}=${show(loc[n]).slice(0, 14)}`).join(', ')
    stack[rs.depth - 1] = `${rs.fn}(${args})` + (rs.ev === 'return' ? ` → ${show(rs.ret).slice(0, 14)}` : '')

    const vars: Record<string, Primitive> = {}
    for (const [k, v] of Object.entries(loc)) {
      if (rowNames.includes(k) || Object.keys(vars).length >= 9) continue
      if (v === null || typeof v === 'number' || typeof v === 'boolean') vars[k] = v
      else vars[k] = show(v).slice(0, 48)
    }
    if (rs.ev === 'return') vars['return'] = show(rs.ret).slice(0, 28)

    if (rs.ev === 'line') lineSteps++
    const tpl = l.explain[rs.line]
    const explain =
      rs.ev === 'return'
        ? rs.fn === '<module>' ? 'The program finished.' : `${rs.fn}() returns ${show(rs.ret)}.${rs.depth > 1 ? ' Control goes back to the caller.' : ''}`
        : tpl
          ? fill(tpl, loc)
          : `About to run line ${rs.line}: ${l.source[rs.line - 1]?.trim()}`
    const first = rows[0]
    steps.push({
      line: rs.line,
      op: rs.ev === 'return' ? 'return' : rs.depth > 1 ? `call depth ${rs.depth}` : 'line',
      explain,
      vars,
      strip: first
        ? {
            label: first.name,
            cells: first.cells.map((c) => (c === null ? '—' : c)),
            hot: Object.keys(first.tones).filter((k) => first.tones[+k] === 'active').map(Number),
            done: Object.keys(first.tones).filter((k) => first.tones[+k] === 'good').map(Number),
            dim: Object.keys(first.tones).filter((k) => first.tones[+k] === 'muted').map(Number),
          }
        : undefined,
      view: { rows, ptrs, win, frames: l.scene === 'frames' ? [...stack] : undefined },
    })
  }

  if (steps.length === 0) throw new Error('The program recorded no steps.')
  const nrows = Math.max(...steps.map((s) => s.view.rows.length), 1)
  return {
    lines: l.source.map((text, k) => ({ n: k + 1, text })),
    steps,
    stats: [
      { label: 'lines executed', value: lineSteps },
      ...(l.id === 'lab' ? [] : [{ label: 'result', value: show(raw.out).slice(0, 40) }]),
      ...(l.stats ? l.stats(raw.out, values) : []),
    ],
    legend: l.legend ?? [
      { color: '#6f7a8c', label: 'Idle' },
      { color: '#ffb020', label: 'Pointer position' },
      { color: '#2F8DF0', label: 'Window / range' },
      { color: '#2ee59d', label: 'Settled' },
    ],
    frame: frameFor(l.scene ?? 'rail', maxLen, nrows),
    verify: { source: l.source.join('\n'), setup: setupFor(l, values), driver: l.driver, expectOut: null, skipLines: [] },
  }
}
