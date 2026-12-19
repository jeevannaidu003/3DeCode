import { LIVE_TRACER, type RawTrace, type Snap } from '../engines/python/liveTrace'
import { cellsOf } from '../lessons/pyBuild'
import type { PyLesson, RowSpec, PointerSpec, SceneKind } from '../lessons/pyLesson'

export interface LabAnalysis {
  time: { lin: number; log: number; exp: number }
  space: { quad: boolean; linear: boolean; stack: 'log' | 'lin' | null }
  functions: string[]
  recursive: Record<string, { sites: number; halving: boolean; memo: boolean; args: string[] }>
  loops: number
  sorts: boolean
  syntax?: string
  line?: number
  unknown?: string
}

export interface LabTrace extends RawTrace {
  stdout?: string
}

/** The live tracer, extended to hand back what the program printed. */
export const LAB_TRACER = LIVE_TRACER.replace('"version": sys.version.split()[0]}', '"version": sys.version.split()[0], "stdout": _ns.get("_STDOUT", "")}')

/** Runs the learner's code under the tracer. The code is compiled as "<lab>", so every line it executes, at top level or in a function, is recorded. */
export function labDriver(code: string): string {
  return `import json, io, contextlib
_U = json.loads(${JSON.stringify(JSON.stringify(code))})
_buf = io.StringIO()
try:
    with contextlib.redirect_stdout(_buf):
        exec(compile(_U, "<lab>", "exec"), {"__name__": "__main__"})
finally:
    _STDOUT = _buf.getvalue()[:4000]
OUT = None
`
}

const poly = (lin: number, log: number) => {
  if (lin === 0 && log === 0) return '1'
  const n = lin === 0 ? '' : lin === 1 ? 'n' : `n^${lin}`
  const l = log === 0 ? '' : log === 1 ? 'log n' : `(log n)^${log}`
  return [n, l].filter(Boolean).join(' ')
}
export const fmtTime = (a: LabAnalysis) => (a.time.exp ? `O(${a.time.exp}^n)` : `O(${poly(a.time.lin, a.time.log)})`)
export const fmtSpace = (a: LabAnalysis) => {
  if (a.space.quad) return 'O(n^2)'
  if (a.space.linear || a.space.stack === 'lin') return 'O(n)'
  if (a.space.stack === 'log') return 'O(log n)'
  return 'O(1)'
}

const isCode = (v: Snap | undefined) => typeof v === 'object' && v !== null && !Array.isArray(v) && 'repr' in v && /^<(function|class|module|built-in)/.test((v as { repr: string }).repr)

/** One plain sentence for a line of Python, from its shape alone. */
export function explainLine(text: string): string {
  const t = text.trim()
  let m: RegExpMatchArray | null
  if (t === '' || t.startsWith('#')) return 'A comment or blank line: nothing happens.'
  if ((m = t.match(/^def\s+(\w+)\s*\(/))) return `Defines the function ${m[1]}. Nothing runs until it is called.`
  if ((m = t.match(/^class\s+(\w+)/))) return `Defines the class ${m[1]}.`
  if ((m = t.match(/^for\s+(.+?)\s+in\s+(.+):$/))) return `Loop header: takes the next item of ${m[2]} and stores it in ${m[1]}. When there are no items left the loop ends.`
  if ((m = t.match(/^while\s+(.+):$/))) return `Loop header: checks ${m[1]}. The body runs again only while this is True.`
  if ((m = t.match(/^(if|elif)\s+(.+):$/))) return `Checks ${m[2]}. The indented lines below run only if it is True.`
  if (t === 'else:') return 'No earlier condition was True, so the else branch runs.'
  if (t === 'break') return 'Leaves the loop immediately.'
  if (t === 'continue') return 'Skips the rest of this pass and starts the next one.'
  if (t === 'pass') return 'Does nothing.'
  if ((m = t.match(/^return\b\s*(.*)$/))) return m[1] ? `Evaluates ${m[1]} and hands it back to the caller. The function ends.` : 'Ends the function and returns None.'
  if ((m = t.match(/^print\((.*)\)$/))) return `Prints ${m[1]} to the output.`
  if ((m = t.match(/^import\s+(.+)$/)) || (m = t.match(/^from\s+(.+)\s+import\s+/))) return `Loads ${m[1]}.`
  if ((m = t.match(/^(\w+)\s*(\+|-|\*|\/|\/\/|%|\*\*)=\s*(.+)$/))) return `Updates ${m[1]}: ${m[1]} ${m[2]} ${m[3]}, stored back in ${m[1]}.`
  if ((m = t.match(/^(\w+)\[(.+?)\]\s*=\s*(.+)$/))) return `Stores ${m[3]} at position ${m[2]} of ${m[1]}.`
  if ((m = t.match(/^(.+?)\s*=\s*(.+)$/)) && !t.includes('==')) return `Evaluates ${m[2]} and stores it in ${m[1]}.`
  if ((m = t.match(/^(\w+)\.(\w+)\(/))) return `Calls ${m[1]}.${m[2]}(...) on ${m[1]}.`
  return `Runs ${t}.`
}

const INDEXY = ['i', 'j', 'k', 'l', 'r', 'lo', 'hi', 'low', 'high', 'left', 'right', 'mid', 'start', 'end', 'p', 'q', 'idx', 'pos', 'slow', 'fast', 'cur', 'head', 'tail', 'top']

function rowCandidates(steps: RawTrace['steps']) {
  const info = new Map<string, { first: number; max: number; kind: 'list' | 'str'; nums: boolean; steps: number }>()
  steps.forEach((s, k) => {
    for (const [name, v] of Object.entries(s.loc)) {
      if (isCode(v)) continue
      const c = cellsOf(v)
      if (!c) continue
      const isStr = !Array.isArray(v) && typeof v === 'object' && v !== null && 'str' in v
      const nested = Array.isArray(v) && v.some((x) => Array.isArray(x) || (typeof x === 'object' && x !== null))
      if (nested) continue
      const e = info.get(name) ?? { first: k, max: 0, kind: isStr ? 'str' : 'list', nums: true, steps: 0 }
      e.max = Math.max(e.max, c.length)
      e.steps++
      if (c.some((x) => typeof x !== 'number')) e.nums = false
      info.set(name, e)
    }
  })
  return info
}

export function buildLabLesson(code: string, raw: LabTrace, a: LabAnalysis): PyLesson {
  const source = code.replace(/\s+$/, '').split('\n')
  const info = rowCandidates(raw.steps)
  const lists = [...info.entries()].filter(([, e]) => e.kind === 'list' && e.max >= 1 && e.max <= 40).sort((x, y) => x[1].first - y[1].first)
  const strs = [...info.entries()].filter(([, e]) => e.kind === 'str' && e.max >= 1 && e.max <= 30).sort((x, y) => x[1].first - y[1].first)
  const chosen = (lists.length ? lists : strs).slice(0, 3)
  const rows: RowSpec[] = chosen.map(([name]) => ({ name }))
  let steps = raw.steps
  if (rows.length === 0) {
    // nothing list-like to draw: show the current line number as a single cell so the run is still visible
    rows.push({ name: '__line', label: 'current line', int: true })
    steps = steps.map((s) => ({ ...s, loc: { ...s.loc, __line: s.line } }))
  }
  else {
    // before a list is first assigned there is nothing to draw: show its first value so the view is never empty
    const firstSeen = new Map<string, { at: number; v: Snap }>()
    for (const [name] of chosen) {
      const at = steps.findIndex((s) => cellsOf(s.loc[name]) !== null)
      if (at > 0) firstSeen.set(name, { at, v: steps[at].loc[name] })
    }
    if (firstSeen.size) {
      steps = steps.map((s, k) => {
        const add: Record<string, Snap> = {}
        for (const [name, f] of firstSeen) if (k < f.at && s.loc[name] === undefined) add[name] = f.v
        return Object.keys(add).length ? { ...s, loc: { ...s.loc, ...add } } : s
      })
    }
  }
  const main = chosen[0]?.[1]
  const rowLen = main ? main.max : 0
  const pointers: PointerSpec[] = []
  if (main) {
    const stats = new Map<string, { min: number; max: number; changes: number; last: number | null }>()
    for (const s of raw.steps) {
      for (const [name, v] of Object.entries(s.loc)) {
        if (typeof v !== 'number' || !Number.isInteger(v) || info.has(name)) continue
        const e = stats.get(name) ?? { min: v, max: v, changes: 0, last: null }
        e.min = Math.min(e.min, v)
        e.max = Math.max(e.max, v)
        if (e.last !== null && e.last !== v) e.changes++
        e.last = v
        stats.set(name, e)
      }
    }
    const score = (n: string, e: { min: number; max: number; changes: number }) => (INDEXY.includes(n) ? 100 : 0) + Math.min(e.changes, 20)
    const picks = [...stats.entries()]
      .filter(([, e]) => e.min >= 0 && e.max <= rowLen && e.changes >= 1)
      .sort((x, y) => score(y[0], y[1]) - score(x[0], x[1]))
      .slice(0, 3)
    picks.forEach(([name]) => pointers.push({ name }))
  }
  const recursive = steps.some((s) => s.depth > 1 && steps.some((t) => t.depth < s.depth && t.fn === s.fn))
  const recName = Object.keys(a.recursive)[0]
  const numericBars = !!main && main.nums && !recursive && rowLen <= 24 && chosen[0] && steps.every((s) => cellsOf(s.loc[chosen[0][0]])?.every((x) => typeof x === 'number' && x >= 0 && x <= 200) ?? true)
  const scene: SceneKind = recursive ? 'frames' : numericBars ? 'bars' : 'rail'

  const executed = new Set(steps.map((s) => s.line))
  const explain: Record<number, string> = {}
  for (const n of executed) explain[n] = explainLine(source[n - 1] ?? '')

  const maxDepth = steps.reduce((m, s) => Math.max(m, s.depth), 0)
  const lineCount = steps.filter((s) => s.ev === 'line').length
  const time = fmtTime(a)
  const space = fmtSpace(a)

  const recNotes = Object.entries(a.recursive).map(([n, r]) => `${n} calls itself ${r.sites === 1 ? 'once' : `${r.sites} times`}${r.memo ? ' and remembers earlier answers (memoisation)' : ''}${r.halving ? ', splitting the problem in half each time' : ''}.`)
  const sections = [
    { title: 'What your code does', body: [`${source.length} lines, ${a.functions.length ? `${a.functions.length} function${a.functions.length === 1 ? '' : 's'} (${a.functions.join(', ')})` : 'no functions'}, ${a.loops} loop${a.loops === 1 ? '' : 's'}.`, ...recNotes] },
    { title: 'How to read the 3D view', body: ['Lists that your program builds are drawn as rows of cells. Integer variables that look like positions (i, j, lo, hi, mid...) become pointers over the first list. Step through the code and watch both change.', recursive ? 'Your code is recursive, so the call stack is drawn as a tower: each call is one block.' : 'If your code has no lists, the cell shows the current line number.'] },
    { title: 'Complexity', body: [`Estimated time ${time}, space ${space}. This is read from the shape of your code (loops, recursion, sorting, copies), so treat it as a good guide rather than a proof. n means the size of your input.`] },
  ]
  const complexity: PyLesson['complexity'] = {
    rows: [
      ['Time (estimated)', time, 'Counted from nested loops, recursion, sorting and slicing in your code.'],
      ['Space (estimated)', space, 'Counted from lists, dictionaries and copies that grow, plus the call stack.'],
      ['This run', `${lineCount} lines executed`, 'Measured on your actual input.'],
      ['Deepest call stack', `${maxDepth}`, 'Measured: 1 means no function calls into other code.'],
    ],
    notes: ['The estimate assumes the worst case and ignores constants.', ...(a.sorts ? ['Sorting adds a log n factor.'] : []), ...recNotes],
  }

  raw.steps = steps
  return {
    id: 'lab',
    title: 'Your code',
    tagline: 'Your own Python, executed for real and replayed step by step.',
    inputs: [],
    defaults: {},
    presets: [],
    source,
    driver: '',
    scene,
    frameArgs: recName ? a.recursive[recName].args : undefined,
    rows,
    pointers,
    explain,
    concept: { sections },
    complexity,
    practice: [],
  }
}
