import type { Trace, TraceStep, CodeLine } from '../../execution/types'

export type Order = 'asc' | 'desc'

export interface BubbleVars extends Record<string, number | boolean | string | null | undefined> {
  n: number | null
  i: number | null
  j: number | null
  'arr[j]': number | null
  'arr[j+1]': number | null
  swapped: boolean | null
}

/**
 * The Python source shown to the student. Line numbers in the trace
 * refer to this exact text. `ORDER_OP` is substituted for asc/desc.
 */
export function bubbleSortSource(order: Order): CodeLine[] {
  const op = order === 'asc' ? '>' : '<'
  const lines = [
    'def bubble_sort(arr):',
    '    n = len(arr)',
    '    for i in range(n - 1):',
    '        swapped = False',
    '        for j in range(n - 1 - i):',
    `            if arr[j] ${op} arr[j + 1]:`,
    '                arr[j], arr[j + 1] = arr[j + 1], arr[j]',
    '                swapped = True',
    '        if not swapped:',
    '            break',
    '    return arr',
  ]
  return lines.map((text, k) => ({ n: k + 1, text }))
}

/** Named line numbers so the generator never uses magic numbers. */
export const L = {
  def: 1,
  n: 2,
  outer: 3,
  swappedInit: 4,
  inner: 5,
  cmp: 6,
  swap: 7,
  swappedSet: 8,
  check: 9,
  brk: 10,
  ret: 11,
} as const

export type BubbleStep = TraceStep<number[], BubbleVars>
export type BubbleTrace = Trace<number[], BubbleVars>

/**
 * Executes bubble sort and records one TraceStep per meaningful
 * statement, mirroring the Python above line-for-line.
 * Pure function: same input -> same trace.
 */
export function generateBubbleTrace(input: number[], order: Order = 'asc'): BubbleTrace {
  const arr = input.slice()
  const n = arr.length
  const steps: BubbleStep[] = []
  let comparisons = 0
  let swaps = 0
  let passes = 0

  const wrongOrder = (a: number, b: number) => (order === 'asc' ? a > b : a < b)
  const word = order === 'asc' ? 'greater' : 'smaller'

  const vars: BubbleVars = {
    n: null,
    i: null,
    j: null,
    'arr[j]': null,
    'arr[j+1]': null,
    swapped: null,
  }

  let sortedFrom = n // indices >= sortedFrom are final

  const push = (
    line: number,
    op: BubbleStep['op'],
    explain: string,
    focus: number[] = [],
    swap?: [number, number],
  ) => {
    steps.push({
      line,
      op,
      state: arr.slice(),
      vars: { ...vars },
      explain,
      focus,
      swap,
      sortedFrom,
    })
  }

  push(
    L.def,
    'init',
    `Call bubble_sort on [${arr.join(', ')}] in ${order === 'asc' ? 'ascending' : 'descending'} order.`,
  )

  vars.n = n
  push(L.n, 'init', `n = len(arr) = ${n}. At most ${Math.max(n - 1, 0)} passes are needed.`)

  if (n <= 1) {
    // range(n - 1) is empty: loop body never runs.
    sortedFrom = 0
    push(L.ret, 'done', n === 0 ? 'Empty array: nothing to sort.' : 'A single element is already sorted.')
    return { steps, stats: { comparisons, swaps, passes } }
  }

  for (let i = 0; i < n - 1; i++) {
    vars.i = i
    vars.j = null
    vars['arr[j]'] = null
    vars['arr[j+1]'] = null
    passes++
    push(
      L.outer,
      'pass-start',
      `Pass ${i + 1}: the ${order === 'asc' ? 'largest' : 'smallest'} unsorted value will bubble to index ${n - 1 - i}.`,
    )

    vars.swapped = false
    push(L.swappedInit, 'pass-start', 'Reset swapped = False for this pass.')

    for (let j = 0; j < n - 1 - i; j++) {
      vars.j = j
      vars['arr[j]'] = arr[j]
      vars['arr[j+1]'] = arr[j + 1]
      push(
        L.inner,
        'compare',
        `j = ${j}: look at the adjacent pair at indices ${j} and ${j + 1}.`,
        [j, j + 1],
      )

      comparisons++
      const doSwap = wrongOrder(arr[j], arr[j + 1])
      if (doSwap) {
        push(
          L.cmp,
          'compare',
          `${arr[j]} is ${word} than ${arr[j + 1]}? Yes, so they are out of order.`,
          [j, j + 1],
        )
        const a = arr[j]
        const b = arr[j + 1]
        arr[j] = b
        arr[j + 1] = a
        swaps++
        vars['arr[j]'] = arr[j]
        vars['arr[j+1]'] = arr[j + 1]
        push(L.swap, 'swap', `Swap ${a} and ${b}. They now sit at indices ${j} and ${j + 1} respectively as ${b}, ${a}.`, [j, j + 1], [j, j + 1])
        vars.swapped = true
        push(L.swappedSet, 'swap', 'Record swapped = True: this pass changed the array.', [j, j + 1])
      } else {
        push(
          L.cmp,
          'no-swap',
          `${arr[j]} is not ${word} than ${arr[j + 1]}, so the pair is already in order. No swap.`,
          [j, j + 1],
        )
      }
    }

    sortedFrom = n - 1 - i
    vars.j = null
    vars['arr[j]'] = null
    vars['arr[j+1]'] = null
    push(
      L.check,
      'pass-end',
      `End of pass ${i + 1}: index ${n - 1 - i} (value ${arr[n - 1 - i]}) is now in its final place.`,
      [n - 1 - i],
    )

    if (!vars.swapped) {
      // Everything remaining is already ordered.
      sortedFrom = 0
      push(L.brk, 'early-exit', 'swapped is False: no swaps happened, so the whole array is sorted. Break out early.')
      push(L.ret, 'done', `Return the sorted array [${arr.join(', ')}].`)
      return { steps, stats: { comparisons, swaps, passes } }
    }
  }

  sortedFrom = 0
  push(L.ret, 'done', `Return the sorted array [${arr.join(', ')}].`)
  return { steps, stats: { comparisons, swaps, passes } }
}
