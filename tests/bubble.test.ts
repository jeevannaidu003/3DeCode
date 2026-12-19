import { describe, it, expect } from 'vitest'
import { execFileSync } from 'node:child_process'
import { generateBubbleTrace, bubbleSortSource, L } from '../src/engines/algorithms/sorting/bubbleSort'

function runPython(arr: number[], order: 'asc' | 'desc') {
  const src = bubbleSortSource(order).map((l) => l.text)
  const out = execFileSync('python3', ['-I', 'tools/pytrace.py', JSON.stringify(src), JSON.stringify(arr)], { encoding: 'utf8' })
  return JSON.parse(out) as { result: number[]; counts: Record<string, number> }
}

function rnd(seed: number) {
  let s = seed
  return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296)
}

const cases: [string, number[]][] = [
  ['empty', []],
  ['single', [7]],
  ['two sorted', [1, 2]],
  ['two reversed', [2, 1]],
  ['sorted', [1, 2, 3, 4, 5]],
  ['reversed', [9, 7, 5, 3, 1]],
  ['duplicates', [4, 2, 4, 1, 2, 4]],
  ['all equal', [3, 3, 3, 3]],
  ['negatives', [-5, 12, 0, -20, 7]],
  ['demo', [64, 34, 25, 12, 22, 11, 90]],
]
const r = rnd(42)
for (let k = 0; k < 20; k++) {
  const len = 2 + Math.floor(r() * 10)
  cases.push([`random ${k}`, Array.from({ length: len }, () => Math.floor(r() * 100) - 20)])
}

describe.each(['asc', 'desc'] as const)('bubble trace (%s)', (order) => {
  it.each(cases)('%s matches real Python', (_name, arr) => {
    const trace = generateBubbleTrace(arr, order)
    const py = runPython(arr, order)
    const last = trace.steps[trace.steps.length - 1]

    const expected = arr.slice().sort((a, b) => (order === 'asc' ? a - b : b - a))
    expect(last.state).toEqual(expected)
    expect(py.result).toEqual(expected)

    // Line-execution counts from real Python must equal the trace's counts.
    const lineCount = (n: number) => trace.steps.filter((s) => s.line === n).length
    const pyCount = (n: number) => py.counts[String(n)] ?? 0
    expect(trace.stats.comparisons).toBe(pyCount(L.cmp))
    expect(trace.stats.swaps).toBe(pyCount(L.swap))
    expect(trace.stats.passes).toBe(pyCount(L.swappedInit))
    // Steps emitted on the compare line: one per comparison (+1 extra "yes" step per swap).
    expect(lineCount(L.cmp)).toBe(trace.stats.comparisons)
    expect(lineCount(L.swap)).toBe(trace.stats.swaps)
    expect(lineCount(L.swappedSet)).toBe(pyCount(L.swappedSet))
  })

  it('every step has a valid 1-based line and consistent state length', () => {
    const arr = [5, 1, 4, 2, 8]
    const t = generateBubbleTrace(arr, order)
    const maxLine = bubbleSortSource(order).length
    for (const s of t.steps) {
      expect(s.line).toBeGreaterThanOrEqual(1)
      expect(s.line).toBeLessThanOrEqual(maxLine)
      expect(s.state.length).toBe(arr.length)
      expect([...s.state].sort((a, b) => a - b)).toEqual([...arr].sort((a, b) => a - b))
    }
  })

  it('does not mutate the input', () => {
    const arr = [3, 1, 2]
    generateBubbleTrace(arr, order)
    expect(arr).toEqual([3, 1, 2])
  })
})

describe('early exit', () => {
  it('stops after one pass on sorted input', () => {
    const t = generateBubbleTrace([1, 2, 3, 4], 'asc')
    expect(t.stats.passes).toBe(1)
    expect(t.stats.comparisons).toBe(3)
    expect(t.stats.swaps).toBe(0)
    expect(t.steps.some((s) => s.op === 'early-exit')).toBe(true)
  })
})
