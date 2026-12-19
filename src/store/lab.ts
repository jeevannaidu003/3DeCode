import { create } from 'zustand'
import {
  generateBubbleTrace,
  L,
  type BubbleTrace,
  type Order,
} from '../engines/algorithms/sorting/bubbleSort'
import { usePlayer } from '../engines/execution/player'
import { randomArray } from '../utils/parseArray'

export const DEMO = [64, 34, 25, 12, 22, 11, 90]

export const PRESETS: { label: string; make: () => number[] }[] = [
  { label: 'Demo', make: () => DEMO.slice() },
  { label: 'Random', make: () => randomArray(8) },
  { label: 'Reversed', make: () => [90, 75, 60, 45, 30, 15] },
  { label: 'Nearly sorted', make: () => [10, 20, 30, 25, 40, 50, 60] },
  { label: 'Sorted', make: () => [5, 12, 18, 27, 33, 41] },
  { label: 'Duplicates', make: () => [4, 2, 7, 2, 4, 1, 7] },
]

interface Derived {
  trace: BubbleTrace
  /** ids[step][position] = original index of the block sitting at that position. */
  ids: number[][]
  /** Cumulative comparison / swap counts after each step. */
  cmpAt: number[]
  swapAt: number[]
}

/** Replays the swaps in the trace to track each physical block's identity. */
function derive(input: number[], order: Order): Derived {
  const trace = generateBubbleTrace(input, order)
  const perm = input.map((_, i) => i)
  const ids: number[][] = []
  const cmpAt: number[] = []
  const swapAt: number[] = []
  let c = 0
  let s = 0
  for (const step of trace.steps) {
    if (step.swap) {
      const [a, b] = step.swap
      ;[perm[a], perm[b]] = [perm[b], perm[a]]
    }
    if (step.line === L.cmp) c++
    if (step.line === L.swap) s++
    ids.push(perm.slice())
    cmpAt.push(c)
    swapAt.push(s)
  }
  return { trace, ids, cmpAt, swapAt }
}

interface LabState extends Derived {
  input: number[]
  order: Order
  viewKey: number
  apply: (values: number[], order?: Order) => void
  setOrder: (o: Order) => void
  resetView: () => void
}

const initial = derive(DEMO, 'asc')

export const useLab = create<LabState>((set, get) => ({
  input: DEMO,
  order: 'asc',
  viewKey: 0,
  ...initial,
  apply: (values, order) => {
    const o = order ?? get().order
    const d = derive(values, o)
    set({ input: values, order: o, ...d })
    usePlayer.getState().load(d.trace.steps.length)
  },
  setOrder: (o) => get().apply(get().input, o),
  resetView: () => set((s) => ({ viewKey: s.viewKey + 1 })),
}))

// Prime the player with the initial trace length.
usePlayer.getState().load(initial.trace.steps.length)
