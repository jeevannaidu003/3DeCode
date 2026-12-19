import type { CodeLine } from '../../execution/types'
import type { BuiltLesson, GStep } from '../../../lessons/types'
import type { Item, Op } from '../stacks/stack'

export interface QueueView {
  items: Item[]
  op: 'create' | 'call-enqueue' | 'call-dequeue' | 'call-front' | 'check' | 'enqueue' | 'dequeue' | 'front' | 'underflow' | 'done'
  incoming: number | null
  /** Item leaving through the front. */
  left: Item | null
  peeked: number | null
  maxSize: number
}

const HEAD = [
  'from collections import deque',
  '',
  '',
  'class Queue:',
  '    def __init__(self):',
  '        self.items = deque()',
  '',
  '    def enqueue(self, x):',
  '        self.items.append(x)',
  '',
  '    def dequeue(self):',
  '        if not self.items:',
  '            return None',
  '        return self.items.popleft()',
  '',
  '    def front(self):',
  '        if not self.items:',
  '            return None',
  '        return self.items[0]',
  '',
  '',
  'def demo():',
  '    q = Queue()',
]
const L = { init: 6, enq: 9, deqCheck: 12, deqNone: 13, deqOk: 14, frontCheck: 17, frontNone: 18, frontOk: 19, make: 23 }

export function buildQueue(ops: Op[]): BuiltLesson<QueueView> {
  const src = [...HEAD, ...ops.map((o) => `    q.${o.name}(${o.arg ?? ''})`), '    return list(q.items)']
  const items: Item[] = []
  let nextId = 0
  let maxSize = 0
  const counts = { enqueue: 0, dequeue: 0, front: 0, underflow: 0 }
  {
    let n = 0
    for (const o of ops) {
      if (o.name === 'enqueue') n++
      else if (o.name === 'dequeue' && n > 0) n--
      maxSize = Math.max(maxSize, n)
    }
  }
  const steps: GStep<QueueView>[] = []
  const push = (
    line: number,
    op: QueueView['op'],
    explain: string,
    extra: Partial<Pick<QueueView, 'incoming' | 'left' | 'peeked'>> = {},
    x: number | null = null,
    returned: number | string | null = null,
  ) => {
    steps.push({
      line,
      op,
      explain,
      vars: { size: items.length, front: items.length ? items[0].value : null, rear: items.length ? items[items.length - 1].value : null, x, returned },
      strip: { label: 'items (front to rear)', cells: items.map((i) => i.value), hot: items.length ? [0] : [] },
      view: { items: items.map((i) => ({ ...i })), op, incoming: extra.incoming ?? null, left: extra.left ?? null, peeked: extra.peeked ?? null, maxSize },
    })
  }

  push(L.make, 'create', 'Calling Queue() runs __init__ on a new object.')
  push(L.init, 'create', 'self.items = deque(): an empty queue. Items join at the rear and leave from the front.')

  ops.forEach((o, k) => {
    const line = HEAD.length + 1 + k
    if (o.name === 'enqueue') {
      push(line, 'call-enqueue', `q.enqueue(${o.arg}): ${o.arg} joins the line.`, { incoming: o.arg! }, o.arg!)
      items.push({ id: nextId++, value: o.arg! })
      counts.enqueue++
      push(L.enq, 'enqueue', `items.append(${o.arg}) adds it at the rear. The queue now holds ${items.length}.`, {}, o.arg!)
    } else if (o.name === 'dequeue') {
      push(line, 'call-dequeue', 'q.dequeue(): serve the item at the front, if there is one.')
      const empty = items.length === 0
      push(L.deqCheck, 'check', empty ? 'not self.items is True: the queue is empty.' : `not self.items is False: ${items.length} waiting.`)
      if (empty) {
        counts.underflow++
        push(L.deqNone, 'underflow', 'Return None. Nothing to dequeue from an empty queue.', {}, null, 'None')
      } else {
        const first = items.shift()!
        counts.dequeue++
        push(L.deqOk, 'dequeue', `popleft() removes ${first.value} from the front: it arrived first, so it leaves first.`, { left: first }, null, first.value)
      }
    } else {
      push(line, 'call-front', 'q.front(): look at the front item without removing it.')
      const empty = items.length === 0
      push(L.frontCheck, 'check', empty ? 'not self.items is True: the queue is empty.' : 'The queue has a front element to read.')
      if (empty) {
        counts.underflow++
        push(L.frontNone, 'underflow', 'Return None. An empty queue has no front.', {}, null, 'None')
      } else {
        counts.front++
        push(L.frontOk, 'front', `items[0] reads ${items[0].value}. The queue is unchanged.`, { peeked: items[0].id }, null, items[0].value)
      }
    }
  })
  push(src.length, 'done', `Return the remaining items [${items.map((i) => i.value).join(', ')}] from front to rear.`)

  return {
    lines: src.map((text, k): CodeLine => ({ n: k + 1, text })),
    steps,
    stats: [
      { label: 'operations', value: ops.length },
      { label: 'enqueues', value: counts.enqueue },
      { label: 'successful dequeues', value: counts.dequeue },
      { label: 'front reads', value: counts.front },
      { label: 'underflows', value: counts.underflow },
      { label: 'max size', value: maxSize },
    ],
    legend: [
      { color: '#6f7a8c', label: 'Waiting' },
      { color: '#2F8DF0', label: 'Entering' },
      { color: '#ffb020', label: 'Leaving' },
      { color: '#2ee59d', label: 'Front read' },
      { color: '#ff5470', label: 'Underflow' },
    ],
    frame: { width: 0, height: 0, center: [0, 0, 0] },
    verify: {
      source: src.join('\n'),
      setup: '',
      driver: 'OUT = demo()',
      expectOut: items.map((i) => i.value),
      skipLines: [],
    },
  }
}
