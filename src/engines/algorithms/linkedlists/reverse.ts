import type { CodeLine } from '../../execution/types'
import type { BuiltLesson, GStep } from '../../../lessons/types'

export const REV_SOURCE = [
  'class Node:',
  '    def __init__(self, val):',
  '        self.val = val',
  '        self.next = None',
  '',
  '',
  'def reverse(head):',
  '    prev = None',
  '    curr = head',
  '    while curr:',
  '        nxt = curr.next',
  '        curr.next = prev',
  '        prev = curr',
  '        curr = nxt',
  '    return prev',
]
const L = { prev: 8, curr: 9, loop: 10, nxt: 11, rewire: 12, advPrev: 13, advCurr: 14, ret: 15 }

export interface LLNode {
  /** Original position; the node keeps this identity and screen slot for the whole run. */
  id: number
  val: number
  next: number | null
}
export type PtrName = 'head' | 'prev' | 'curr' | 'nxt'

export interface LLView {
  nodes: LLNode[]
  /** Which node each variable refers to (null means None). Unbound names are absent. */
  ptrs: Partial<Record<PtrName, number | null>>
  /** Node whose next pointer was just rewritten. */
  hot: number | null
  op: string
}

export function buildReverse(values: number[]): BuiltLesson<LLView> {
  const n = values.length
  const nodes: LLNode[] = values.map((val, id) => ({ id, val, next: id + 1 < n ? id + 1 : null }))
  const ptrs: LLView['ptrs'] = { head: 0 }
  let hot: number | null = null
  const steps: GStep<LLView>[] = []
  let rewires = 0

  const name = (p: number | null | undefined) => (p === null || p === undefined ? 'None' : `node(${nodes[p].val})`)
  const val = (p: number | null | undefined) => (p === undefined ? null : p === null ? 'None' : nodes[p].val)

  const push = (line: number, op: string, explain: string) => {
    steps.push({
      line,
      op,
      explain,
      vars: { prev: val(ptrs.prev), curr: val(ptrs.curr), nxt: val(ptrs.nxt), head: val(ptrs.head) },
      strip: {
        label: 'next links (node: points to)',
        cells: nodes.map((x) => `${x.val}→${x.next === null ? '∅' : nodes[x.next].val}`),
        hot: hot !== null ? [hot] : [],
      },
      view: { nodes: nodes.map((x) => ({ ...x })), ptrs: { ...ptrs }, hot, op },
    })
  }

  ptrs.prev = null
  push(L.prev, 'init', 'prev = None: nothing has been reversed yet, so the reversed part is empty.')
  ptrs.curr = 0
  push(L.curr, 'init', `curr = head: start at the first node, ${name(0)}.`)

  for (;;) {
    const c = ptrs.curr as number | null
    push(
      L.loop,
      'loop',
      c !== null ? `curr is ${name(c)}, which is not None, so there is still a node to process.` : 'curr is None: every node has been processed.',
    )
    if (c === null) break
    ptrs.nxt = nodes[c].next
    push(L.nxt, 'save', `nxt = curr.next saves ${name(ptrs.nxt)} before the link is overwritten. Without this the rest of the list would be lost.`)
    const was = nodes[c].next
    nodes[c].next = ptrs.prev as number | null
    hot = c
    rewires++
    push(L.rewire, 'rewire', `curr.next = prev: ${name(c)} used to point to ${name(was)}; now it points to ${name(ptrs.prev as number | null)}. The arrow flips.`)
    hot = null
    ptrs.prev = c
    push(L.advPrev, 'advance', `prev = curr: the reversed part now starts at ${name(c)}.`)
    ptrs.curr = ptrs.nxt as number | null
    push(L.advCurr, 'advance', `curr = nxt: move on to ${name(ptrs.curr)}.`)
  }
  ptrs.head = ptrs.prev as number | null
  // `head` in the function still refers to the old head; show it unchanged to keep the trace honest.
  ptrs.head = 0
  push(L.ret, 'done', `Return prev = ${name(ptrs.prev as number | null)}: the new head of the reversed list.`)

  const out: number[] = []
  for (let p: number | null = ptrs.prev as number | null; p !== null; p = nodes[p].next) out.push(nodes[p].val)

  return {
    lines: REV_SOURCE.map((text, k): CodeLine => ({ n: k + 1, text })),
    steps,
    stats: [
      { label: 'nodes', value: n },
      { label: 'pointer rewrites', value: rewires },
      { label: 'extra memory', value: 'O(1)' },
      { label: 'new head', value: out[0] },
    ],
    legend: [
      { color: '#2F8DF0', label: 'next pointer' },
      { color: '#ffb020', label: 'Just rewritten' },
      { color: '#2ee59d', label: 'Reversed part' },
      { color: '#6f7a8c', label: 'Not yet reached' },
    ],
    frame: { width: 0, height: 0, center: [0, 0, 0] },
    verify: {
      source: REV_SOURCE.join('\n'),
      setup: `VALS = ${JSON.stringify(values)}\nhead = None\nfor v in reversed(VALS):\n    node = Node(v)\n    node.next = head\n    head = node`,
      driver: 'r = reverse(head)\nOUT = []\nwhile r:\n    OUT.append(r.val)\n    r = r.next',
      expectOut: out,
      skipLines: [],
    },
  }
}
