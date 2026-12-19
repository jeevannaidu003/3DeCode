import type { CodeLine } from '../../execution/types'
import type { BuiltLesson, GStep, Primitive } from '../../../lessons/types'

export type Tone = 'info' | 'active' | 'good' | 'bad' | 'muted'
export interface Ptr {
  label: string
  index: number
  color: string
}
/** What the memory-rail scene draws. `cells` may contain null (an allocated but empty slot). */
export interface ArrView {
  cells: (number | null)[]
  /** Number of slots on the rail, so growth and shrinkage show as slots filling or emptying. */
  capacity: number
  tones: Record<number, Tone>
  ptrs: Ptr[]
  /** Optional element identities. When present, a block keeps its identity as it moves, so swaps slide physically. */
  ids?: number[]
}

const C = { cyan: '#2F8DF0', violet: '#9b8cff', amber: '#ffb020' }
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
const lines = (src: string[]): CodeLine[] => src.map((text, k) => ({ n: k + 1, text }))
const LEGEND = [
  { color: '#6f7a8c', label: 'Untouched' },
  { color: '#ffb020', label: 'Being read or written' },
  { color: '#2F8DF0', label: 'Already visited' },
  { color: '#2ee59d', label: 'Result' },
]

type Draft = { line: number; op: string; explain: string; vars: Record<string, Primitive>; cells: (number | null)[]; capacity: number; tones?: Record<number, Tone>; ptrs?: Ptr[]; ids?: number[] }

function mk({ line, op, explain, vars, cells, capacity, tones = {}, ptrs = [], ids }: Draft): GStep<ArrView> {
  const idx = (t: Tone) => Object.keys(tones).filter((k) => tones[+k] === t).map(Number)
  return {
    line,
    op,
    explain,
    vars,
    strip: { label: 'arr', cells: cells.map((c) => (c === null ? '—' : c)), hot: idx('active'), done: idx('good'), dim: idx('muted') },
    view: { cells: cells.slice(), capacity, tones, ptrs, ids: ids?.slice() },
  }
}

/* ------------------------------------------------------------------ traversal */
export const TRAVERSE_SRC = [
  'def traverse(arr):',
  '    total = 0',
  '    largest = arr[0]',
  '    for i in range(len(arr)):',
  '        total += arr[i]',
  '        if arr[i] > largest:',
  '            largest = arr[i]',
  '    return total, largest',
]

export function buildTraversal(arr: number[]): BuiltLesson<ArrView> {
  const n = arr.length
  const steps: GStep<ArrView>[] = []
  let total = 0
  let largest: number | null = null
  let reads = 0
  let li = 0
  const visited = (upTo: number) => {
    const t: Record<number, Tone> = {}
    for (let k = 0; k < upTo; k++) t[k] = 'info'
    return t
  }
  const push = (line: number, op: string, explain: string, i: number | null, tones: Record<number, Tone>) =>
    steps.push(
      mk({
        line, op, explain, cells: arr, capacity: n, tones,
        vars: { i, 'arr[i]': i !== null && i < n ? arr[i] : null, total: line >= 2 ? total : null, largest },
        ptrs: i !== null && i < n ? [{ label: `i = ${i}`, index: i, color: C.amber }] : [],
      }),
    )
  total = 0
  push(2, 'init', 'total = 0: the running sum starts empty.', null, {})
  largest = arr[0]
  reads++
  push(3, 'init', `largest = arr[0] = ${arr[0]}: the first element is the largest seen so far.`, null, { 0: 'good' })
  for (let i = 0; i < n; i++) {
    push(4, 'loop', `i = ${i}: visit index ${i}. Reading arr[${i}] is one address calculation, O(1).`, i, { ...visited(i), [i]: 'active', [li]: li === i ? 'active' : 'good' })
    total += arr[i]
    reads++
    push(5, 'accumulate', `total += arr[${i}] adds ${arr[i]}; total is now ${total}.`, i, { ...visited(i), [li]: 'good', [i]: 'active' })
    reads++
    if (arr[i] > largest) {
      push(6, 'compare', `arr[${i}] = ${arr[i]} > largest (${largest}), so it is a new maximum.`, i, { ...visited(i), [li]: 'good', [i]: 'active' })
      largest = arr[i]
      li = i
      push(7, 'update', `largest = ${largest}.`, i, { ...visited(i), [i]: 'good' })
    } else {
      push(6, 'compare', `arr[${i}] = ${arr[i]} is not greater than largest (${largest}).`, i, { ...visited(i), [li]: 'good', [i]: 'active' })
    }
  }
  push(4, 'loop', `The range is exhausted: all ${n} elements were visited.`, null, { ...visited(n), [li]: 'good' })
  push(8, 'return', `Return (${total}, ${largest}).`, null, { ...visited(n), [li]: 'good' })
  return {
    lines: lines(TRAVERSE_SRC),
    steps,
    stats: [
      { label: 'elements', value: n },
      { label: 'element reads', value: reads },
      { label: 'sum', value: total },
      { label: 'largest', value: largest! },
    ],
    legend: [
      { color: '#6f7a8c', label: 'Not yet visited' },
      { color: '#ffb020', label: 'Current i' },
      { color: '#2F8DF0', label: 'Visited' },
      { color: '#2ee59d', label: 'Largest so far' },
    ],
    frame: { width: 0, height: 0, center: [0, 0, 0] },
    verify: { source: TRAVERSE_SRC.join('\n'), setup: `ARR = ${JSON.stringify(arr)}`, driver: 'OUT = list(traverse(ARR))', expectOut: [total, largest], skipLines: [] },
  }
}

/* ------------------------------------------------------------- linear search */
export const SEARCH_SRC = [
  'def linear_search(arr, target):',
  '    for i in range(len(arr)):',
  '        if arr[i] == target:',
  '            return i',
  '    return -1',
]

export function buildLinearSearch(arr: number[], target: number): BuiltLesson<ArrView> {
  const n = arr.length
  const steps: GStep<ArrView>[] = []
  let comps = 0
  let result = -1
  const seen = (k: number) => Object.fromEntries(Array.from({ length: k }, (_, j) => [j, 'muted' as Tone]))
  const push = (line: number, op: string, explain: string, i: number | null, tones: Record<number, Tone>) =>
    steps.push(mk({ line, op, explain, cells: arr, capacity: n, tones, vars: { i, 'arr[i]': i !== null && i < n ? arr[i] : null, target }, ptrs: i !== null && i < n ? [{ label: `i = ${i}`, index: i, color: C.amber }] : [] }))
  for (let i = 0; i < n; i++) {
    push(2, 'loop', `i = ${i}: look at index ${i}.`, i, { ...seen(i), [i]: 'active' })
    comps++
    if (arr[i] === target) {
      push(3, 'compare', `arr[${i}] = ${arr[i]} equals the target ${target}.`, i, { ...seen(i), [i]: 'good' })
      result = i
      push(4, 'found', `Return ${i}. Found after ${comps} comparison${comps === 1 ? '' : 's'}.`, i, { ...seen(i), [i]: 'good' })
      break
    }
    push(3, 'compare', `arr[${i}] = ${arr[i]} is not ${target}.`, i, { ...seen(i), [i]: 'active' })
  }
  if (result === -1) {
    push(2, 'loop', 'The range is exhausted without a match.', null, seen(n))
    push(5, 'miss', `Return -1 after ${comps} comparisons: ${target} is not in the array.`, null, seen(n))
  }
  return {
    lines: lines(SEARCH_SRC),
    steps,
    stats: [
      { label: 'array size', value: n },
      { label: 'comparisons', value: comps },
      { label: 'worst case', value: n },
      { label: 'result', value: result },
    ],
    legend: [
      { color: '#6f7a8c', label: 'Not yet checked' },
      { color: '#ffb020', label: 'Checking' },
      { color: '#2d3340', label: 'Ruled out' },
      { color: '#2ee59d', label: 'Found' },
    ],
    frame: { width: 0, height: 0, center: [0, 0, 0] },
    verify: { source: SEARCH_SRC.join('\n'), setup: `ARR = ${JSON.stringify(arr)}\nTARGET = ${target}`, driver: 'OUT = linear_search(ARR, TARGET)', expectOut: result, skipLines: [] },
  }
}

/* ------------------------------------------------------------------ insertion */
export const INSERT_SRC = [
  'def insert_at(arr, index, value):',
  '    arr.append(None)',
  '    i = len(arr) - 1',
  '    while i > index:',
  '        arr[i] = arr[i - 1]',
  '        i -= 1',
  '    arr[index] = value',
  '    return arr',
]

export function buildInsertion(input: number[], rawIndex: number, value: number): BuiltLesson<ArrView> {
  const index = clamp(rawIndex, 0, input.length)
  const n = input.length
  const cells: (number | null)[] = input.slice()
  const steps: GStep<ArrView>[] = []
  let shifts = 0
  let i: number | null = null
  const push = (line: number, op: string, explain: string, tones: Record<number, Tone>, ptrs: Ptr[] = []) =>
    steps.push(mk({ line, op, explain, cells, capacity: n + 1, tones, ptrs, vars: { index, value, i, size: cells.length } }))
  const holePtr = (k: number): Ptr[] => [{ label: `i = ${k}`, index: k, color: C.amber }, { label: `index = ${index}`, index, color: C.violet }]

  cells.push(null)
  push(2, 'append', `arr.append(None) grows the array by one empty slot at the end (slot ${n}).`, { [n]: 'info' })
  i = cells.length - 1
  push(3, 'init', `i = len(arr) - 1 = ${i}: start at the empty slot and work backwards.`, { [i]: 'active' }, holePtr(i))
  while (true) {
    const holds = i > index
    push(4, 'loop', holds ? `i (${i}) > index (${index}): slot ${i} still has to receive a value from the left.` : `i (${i}) is not greater than index (${index}): the hole has reached the insertion point.`, { [i]: 'active' }, holePtr(i))
    if (!holds) break
    cells[i] = cells[i - 1]
    shifts++
    push(5, 'shift', `arr[${i}] = arr[${i - 1}] copies ${cells[i]} one slot to the right.`, { [i]: 'info', [i - 1]: 'active' }, holePtr(i))
    i -= 1
    push(6, 'step', `i -= 1: the hole moves to slot ${i}.`, { [i]: 'active' }, holePtr(i))
  }
  cells[index] = value
  push(7, 'write', `arr[${index}] = ${value} writes the new value into the hole.`, { [index]: 'good' }, [{ label: `index = ${index}`, index, color: C.violet }])
  push(8, 'return', `Return the array. ${shifts} element${shifts === 1 ? ' was' : 's were'} shifted.`, { [index]: 'good' })
  return {
    lines: lines(INSERT_SRC),
    steps,
    stats: [
      { label: 'size before', value: n },
      { label: 'insert at', value: index },
      { label: 'elements shifted', value: shifts },
      { label: 'worst case shifts', value: n },
    ],
    legend: [
      { color: '#6f7a8c', label: 'Untouched' },
      { color: '#ffb020', label: 'Hole / source' },
      { color: '#2F8DF0', label: 'Just shifted' },
      { color: '#2ee59d', label: 'Inserted value' },
    ],
    frame: { width: 0, height: 0, center: [0, 0, 0] },
    verify: { source: INSERT_SRC.join('\n'), setup: `ARR = ${JSON.stringify(input)}\nIDX = ${index}\nVAL = ${value}`, driver: 'OUT = insert_at(ARR, IDX, VAL)', expectOut: cells.slice(), skipLines: [] },
  }
}

/* ------------------------------------------------------------------- deletion */
export const DELETE_SRC = [
  'def delete_at(arr, index):',
  '    removed = arr[index]',
  '    for i in range(index, len(arr) - 1):',
  '        arr[i] = arr[i + 1]',
  '    arr.pop()',
  '    return removed',
]

export function buildDeletion(input: number[], rawIndex: number): BuiltLesson<ArrView> {
  const n = input.length
  const index = clamp(rawIndex, 0, n - 1)
  const cells: (number | null)[] = input.slice()
  const steps: GStep<ArrView>[] = []
  let shifts = 0
  let i: number | null = null
  let removed: number | null = null
  const push = (line: number, op: string, explain: string, tones: Record<number, Tone>, ptrs: Ptr[] = []) =>
    steps.push(mk({ line, op, explain, cells, capacity: n, tones, ptrs, vars: { index, removed, i, size: cells.length } }))
  removed = input[index]
  push(2, 'read', `removed = arr[${index}] = ${removed}: save the value that is about to be overwritten.`, { [index]: 'bad' }, [{ label: `index = ${index}`, index, color: C.violet }])
  for (let k = index; k < n - 1; k++) {
    i = k
    push(3, 'loop', `i = ${k}: slot ${k} will take the value from slot ${k + 1}.`, { [k]: 'active', [k + 1]: 'info' }, [{ label: `i = ${k}`, index: k, color: C.amber }])
    cells[k] = cells[k + 1]
    shifts++
    push(4, 'shift', `arr[${k}] = arr[${k + 1}] copies ${cells[k]} one slot to the left.`, { [k]: 'info', [k + 1]: 'active' }, [{ label: `i = ${k}`, index: k, color: C.amber }])
  }
  push(3, 'loop', 'The range is exhausted: every element after the gap has moved left.', { [n - 1]: 'bad' })
  cells.pop()
  push(5, 'pop', `arr.pop() removes the duplicate left in the last slot. The array now has ${cells.length} element${cells.length === 1 ? '' : 's'}.`, cells.length ? { [Math.min(index, cells.length - 1)]: 'good' } : {})
  push(6, 'return', `Return ${removed}.`, cells.length ? { [Math.min(index, cells.length - 1)]: 'good' } : {})
  return {
    lines: lines(DELETE_SRC),
    steps,
    stats: [
      { label: 'size before', value: n },
      { label: 'deleted index', value: index },
      { label: 'elements shifted', value: shifts },
      { label: 'worst case shifts', value: n - 1 },
    ],
    legend: [
      { color: '#6f7a8c', label: 'Untouched' },
      { color: '#ff5470', label: 'Deleted value' },
      { color: '#ffb020', label: 'Source being copied' },
      { color: '#2F8DF0', label: 'Shifted left' },
    ],
    frame: { width: 0, height: 0, center: [0, 0, 0] },
    verify: { source: DELETE_SRC.join('\n'), setup: `ARR = ${JSON.stringify(input)}\nIDX = ${index}`, driver: 'OUT = [delete_at(ARR, IDX), ARR]', expectOut: [removed, cells.slice()], skipLines: [] },
  }
}

/* ------------------------------------------------------------------- reversal */
export const REVERSE_SRC = [
  'def reverse(arr):',
  '    left = 0',
  '    right = len(arr) - 1',
  '    while left < right:',
  '        arr[left], arr[right] = arr[right], arr[left]',
  '        left += 1',
  '        right -= 1',
  '    return arr',
]

export function buildReversal(input: number[]): BuiltLesson<ArrView> {
  const n = input.length
  const cells: (number | null)[] = input.slice()
  const steps: GStep<ArrView>[] = []
  const ids = input.map((_, k) => k)
  let left: number | null = null
  let right: number | null = null
  let swaps = 0
  const fixed = (l: number, r: number) => {
    const t: Record<number, Tone> = {}
    for (let k = 0; k < l; k++) t[k] = 'good'
    for (let k = r + 1; k < n; k++) t[k] = 'good'
    return t
  }
  const push = (line: number, op: string, explain: string, tones: Record<number, Tone>, ptrs: Ptr[] = []) =>
    steps.push(mk({ line, op, explain, cells, capacity: n, tones, ptrs, ids, vars: { left, right } }))
  const both = (): Ptr[] => [{ label: `left = ${left}`, index: left!, color: C.cyan }, { label: `right = ${right}`, index: right!, color: C.violet }]
  left = 0
  push(2, 'init', 'left = 0: the first pointer starts at the front.', { 0: 'active' }, [{ label: 'left = 0', index: 0, color: C.cyan }])
  right = n - 1
  push(3, 'init', `right = len(arr) - 1 = ${right}: the second pointer starts at the back.`, { 0: 'active', [right]: 'active' }, both())
  while (true) {
    const holds = left < right
    push(4, 'loop', holds ? `left (${left}) < right (${right}): there is still a pair to swap.` : `left (${left}) >= right (${right}): the pointers met, so every pair is swapped.`, { ...fixed(left, right), [left]: 'active', [right]: 'active' }, both())
    if (!holds) break
    const t = cells[left]
    cells[left] = cells[right]
    cells[right] = t
    const ti = ids[left]
    ids[left] = ids[right]
    ids[right] = ti
    swaps++
    push(5, 'swap', `Swap arr[${left}] and arr[${right}]: ${cells[right]} and ${cells[left]} trade places.`, { ...fixed(left, right), [left]: 'info', [right]: 'info' }, both())
    left += 1
    push(6, 'step', `left += 1: left is now ${left}.`, { ...fixed(left - 1, right), [left - 1]: 'good', [right]: 'active' }, both())
    right -= 1
    push(7, 'step', `right -= 1: right is now ${right}.`, { ...fixed(left, right), }, left <= n - 1 && right >= 0 ? both() : [])
  }
  push(8, 'return', `Return the reversed array after ${swaps} swap${swaps === 1 ? '' : 's'}.`, Object.fromEntries(cells.map((_, k) => [k, 'good' as Tone])))
  return {
    lines: lines(REVERSE_SRC),
    steps,
    stats: [
      { label: 'elements', value: n },
      { label: 'swaps', value: swaps },
      { label: 'expected swaps floor(n/2)', value: Math.floor(n / 2) },
      { label: 'extra memory', value: 'O(1)' },
    ],
    legend: [
      { color: '#6f7a8c', label: 'Not yet swapped' },
      { color: '#ffb020', label: 'Pointers' },
      { color: '#2F8DF0', label: 'Just swapped' },
      { color: '#2ee59d', label: 'In final position' },
    ],
    frame: { width: 0, height: 0, center: [0, 0, 0] },
    verify: { source: REVERSE_SRC.join('\n'), setup: `ARR = ${JSON.stringify(input)}`, driver: 'OUT = reverse(ARR)', expectOut: cells.slice(), skipLines: [] },
  }
}
