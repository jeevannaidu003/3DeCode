import type { CodeLine } from '../../execution/types'
import type { BuiltLesson, GStep } from '../../../lessons/types'

export const BS_SOURCE = [
  'def binary_search(arr, target):',
  '    low = 0',
  '    high = len(arr) - 1',
  '    while low <= high:',
  '        mid = (low + high) // 2',
  '        if arr[mid] == target:',
  '            return mid',
  '        elif arr[mid] < target:',
  '            low = mid + 1',
  '        else:',
  '            high = mid - 1',
  '    return -1',
]

const L = { low: 2, high: 3, loop: 4, mid: 5, eq: 6, ret: 7, lt: 8, goRight: 9, goLeft: 11, miss: 12 }

export interface BSView {
  arr: number[]
  target: number
  low: number | null
  high: number | null
  mid: number | null
  /** Index where the target was found. */
  found: number | null
  /** The search ended without finding the target. */
  missed: boolean
}

type BSStep = GStep<BSView>

/** Mirrors the Python above. One step per executed line (while-header counts each time it is evaluated). */
export function buildBinarySearch(arr: number[], target: number): BuiltLesson<BSView> {
  const steps: BSStep[] = []
  let low: number | null = null
  let high: number | null = null
  let mid: number | null = null
  let found: number | null = null
  let missed = false
  let iterations = 0
  let comparisons = 0

  const push = (line: number, op: string, explain: string) => {
    steps.push({
      line,
      op,
      explain,
      vars: { low, high, mid, 'arr[mid]': mid !== null && mid >= 0 && mid < arr.length ? arr[mid] : null, target },
      strip: {
        label: 'arr',
        cells: arr,
        hot: mid !== null && found === null && !missed ? [mid] : [],
        done: found !== null ? [found] : [],
        dim: low !== null && high !== null ? arr.map((_, i) => i).filter((i) => i < low! || i > high!) : [],
      },
      view: { arr: arr.slice(), target, low, high, mid, found, missed },
    })
  }

  low = 0
  push(L.low, 'init', `low = 0: the search starts at the first index.`)
  high = arr.length - 1
  push(L.high, 'init', `high = len(arr) - 1 = ${high}: the search ends at the last index.`)

  for (;;) {
    const holds = low <= high
    push(
      L.loop,
      'loop',
      holds
        ? `low (${low}) <= high (${high}), so the search window [${low}..${high}] still holds ${high - low + 1} element${high - low === 0 ? '' : 's'}.`
        : `low (${low}) > high (${high}): the window is empty, so the target is not in the array.`,
    )
    if (!holds) break
    iterations++
    mid = Math.floor((low + high) / 2)
    push(L.mid, 'mid', `mid = (${low} + ${high}) // 2 = ${mid}. Check the middle of the window.`)
    comparisons++
    if (arr[mid] === target) {
      push(L.eq, 'compare', `arr[${mid}] = ${arr[mid]} equals the target ${target}.`)
      found = mid
      push(L.ret, 'found', `Return ${mid}: the target ${target} is at index ${mid}.`)
      return finish()
    }
    push(L.eq, 'compare', `arr[${mid}] = ${arr[mid]} is not equal to ${target}.`)
    if (arr[mid] < target) {
      push(L.lt, 'compare', `arr[${mid}] = ${arr[mid]} < ${target}, so the target can only be to the right.`)
      low = mid + 1
      push(L.goRight, 'discard-left', `low = mid + 1 = ${low}. Everything up to index ${mid} is discarded.`)
    } else {
      push(L.lt, 'compare', `arr[${mid}] = ${arr[mid]} > ${target}, so the target can only be to the left.`)
      high = mid - 1
      push(L.goLeft, 'discard-right', `high = mid - 1 = ${high}. Everything from index ${mid} onward is discarded.`)
    }
  }
  mid = null
  missed = true
  push(L.miss, 'miss', 'Return -1: the window emptied without finding the target.')
  return finish()

  function finish(): BuiltLesson<BSView> {
    const result = found === null ? -1 : found
    return {
      lines: BS_SOURCE.map((text, k): CodeLine => ({ n: k + 1, text })),
      steps,
      stats: [
        { label: 'array size', value: arr.length },
        { label: 'iterations', value: iterations },
        { label: 'comparisons of arr[mid]', value: comparisons },
        { label: 'worst case (floor(log2 n)+1)', value: Math.floor(Math.log2(Math.max(arr.length, 1))) + 1 },
        { label: 'result', value: result },
      ],
      legend: [
        { color: '#6f7a8c', label: 'In window' },
        { color: '#ffb020', label: 'mid' },
        { color: '#2d3340', label: 'Discarded' },
        { color: '#2ee59d', label: 'Found' },
      ],
      frame: { width: 0, height: 0, center: [0, 0, 0] },
      verify: {
        source: BS_SOURCE.join('\n'),
        setup: `ARR = ${JSON.stringify(arr)}\nTARGET = ${target}`,
        driver: 'OUT = binary_search(ARR, TARGET)',
        expectOut: result,
        skipLines: [],
      },
    }
  }
}
