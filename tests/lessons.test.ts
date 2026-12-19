import { describe, it, expect } from 'vitest'
import { execFileSync } from 'node:child_process'
import { HARNESS, compareTraced, type TracedResult } from '../src/engines/python/traced'
import type { BuiltLesson } from '../src/lessons/types'
import { buildBinarySearch } from '../src/engines/algorithms/searching/binarySearch'
import { buildStack, type Op } from '../src/engines/algorithms/stacks/stack'
import { buildQueue } from '../src/engines/algorithms/queues/queue'
import { buildReverse } from '../src/engines/algorithms/linkedlists/reverse'

function runPython(b: BuiltLesson): TracedResult {
  const v = b.verify
  const code =
    `LAB_SRC = ${JSON.stringify(JSON.stringify(v.source))}\n` +
    `LAB_SETUP = ${JSON.stringify(JSON.stringify(v.setup))}\n` +
    `LAB_DRIVER = ${JSON.stringify(JSON.stringify(v.driver))}\n` +
    HARNESS +
    '\nprint(json.dumps({"out": _ns["OUT"], "counts": _counts, "version": sys.version.split()[0]}))'
  return JSON.parse(execFileSync('python3', ['-I', '-c', code], { encoding: 'utf8' })) as TracedResult
}

function check(b: BuiltLesson) {
  const cmp = compareTraced(b.verify, b.steps, runPython(b))
  const bad = cmp.rows.filter((r) => !r.ok)
  expect(bad).toEqual([])
  expect(b.steps.length).toBeGreaterThan(0)
  for (const s of b.steps) {
    expect(s.line).toBeGreaterThanOrEqual(1)
    expect(s.line).toBeLessThanOrEqual(b.lines.length)
  }
}

function rnd(seed: number) {
  let s = seed
  return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296)
}
const R = rnd(7)
const ri = (a: number, b: number) => a + Math.floor(R() * (b - a + 1))

describe('binary search trace vs CPython', () => {
  const fixed: [number[], number][] = [
    [[3, 8, 12, 19, 25, 31, 44, 57, 63, 78], 44],
    [[1, 2], 1],
    [[1, 2], 2],
    [[1, 2], 5],
    [[1, 2], -5],
    [[5, 5, 5, 5], 5],
    [[1, 3, 5, 7, 9, 11, 13], 7],
    [[1, 3, 5, 7, 9, 11, 13], 8],
  ]
  it.each(fixed)('%j target %i', (arr, t) => check(buildBinarySearch(arr, t)))
  it('random', () => {
    for (let k = 0; k < 40; k++) {
      const n = ri(2, 16)
      const arr = Array.from({ length: n }, () => ri(-30, 60)).sort((a, b) => a - b)
      const t = R() < 0.5 ? arr[ri(0, n - 1)] : ri(-40, 70)
      check(buildBinarySearch(arr, t))
    }
  })
})

function randomOps(names: string[], withArg: string, n: number): Op[] {
  return Array.from({ length: n }, () => {
    const name = names[ri(0, names.length - 1)]
    return name === withArg ? { name, arg: ri(-20, 99) } : { name }
  })
}

describe('stack trace vs CPython', () => {
  it.each([
    [[{ name: 'push', arg: 4 }, { name: 'push', arg: 9 }, { name: 'push', arg: 2 }]],
    [[{ name: 'pop' }, { name: 'peek' }]],
    [[{ name: 'push', arg: 3 }, { name: 'pop' }, { name: 'pop' }, { name: 'peek' }, { name: 'push', arg: 1 }, { name: 'peek' }]],
  ] as [Op[]][])('fixed %#', (ops) => check(buildStack(ops)))
  it('random', () => {
    for (let k = 0; k < 40; k++) check(buildStack(randomOps(['push', 'pop', 'peek'], 'push', ri(1, 16))))
  })
})

describe('queue trace vs CPython', () => {
  it.each([
    [[{ name: 'enqueue', arg: 4 }, { name: 'enqueue', arg: 9 }, { name: 'dequeue' }]],
    [[{ name: 'dequeue' }, { name: 'front' }]],
  ] as [Op[]][])('fixed %#', (ops) => check(buildQueue(ops)))
  it('random', () => {
    for (let k = 0; k < 40; k++) check(buildQueue(randomOps(['enqueue', 'dequeue', 'front'], 'enqueue', ri(1, 16))))
  })
})

describe('linked list reversal trace vs CPython', () => {
  it.each([[[1, 2]], [[5]], [[1, 2, 3, 4, 5]], [[9, 9, 1]]])('fixed %j', (v) => check(buildReverse(v)))
  it('random', () => {
    for (let k = 0; k < 30; k++) check(buildReverse(Array.from({ length: ri(1, 8) }, () => ri(-20, 99))))
  })
})

import { buildDeletion, buildInsertion, buildLinearSearch, buildReversal, buildTraversal } from '../src/engines/algorithms/arrays/arrays'
const rarr = (lo: number, hi: number) => Array.from({ length: ri(lo, hi) }, () => ri(-30, 60))

describe('array lessons trace vs CPython', () => {
  it('traversal', () => {
    for (const a of [[5], [3, 8, 2], [-4, -9, -1], [1, 2, 3, 4]]) check(buildTraversal(a))
    for (let k = 0; k < 25; k++) check(buildTraversal(rarr(1, 12)))
  })
  it('linear search', () => {
    for (const [a, t] of [[[1], 1], [[1], 2], [[5, 2, 5, 8], 5], [[4, 6, 8], 8]] as [number[], number][]) check(buildLinearSearch(a, t))
    for (let k = 0; k < 25; k++) {
      const a = rarr(1, 12)
      check(buildLinearSearch(a, R() < 0.6 ? a[ri(0, a.length - 1)] : 999))
    }
  })
  it('insertion, including out-of-range indices that are clamped', () => {
    for (const [a, i] of [[[1, 2, 3], 0], [[1, 2, 3], 3], [[1], 0], [[1, 2, 3], 50], [[1, 2, 3], -4]] as [number[], number][]) check(buildInsertion(a, i, 9))
    for (let k = 0; k < 25; k++) {
      const a = rarr(1, 11)
      check(buildInsertion(a, ri(0, a.length), ri(-9, 9)))
    }
  })
  it('deletion', () => {
    for (const [a, i] of [[[1, 2, 3], 0], [[1, 2, 3], 2], [[1], 0], [[1, 2, 3], 50]] as [number[], number][]) check(buildDeletion(a, i))
    for (let k = 0; k < 25; k++) {
      const a = rarr(1, 12)
      check(buildDeletion(a, ri(0, a.length - 1)))
    }
  })
  it('reversal', () => {
    for (const a of [[1], [1, 2], [1, 2, 3], [1, 2, 3, 4]]) check(buildReversal(a))
    for (let k = 0; k < 25; k++) check(buildReversal(rarr(1, 12)))
  })
})
