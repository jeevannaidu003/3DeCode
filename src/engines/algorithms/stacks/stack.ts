import type { CodeLine } from '../../execution/types'
import type { BuiltLesson, GStep } from '../../../lessons/types'

export interface Op {
  name: string
  arg?: number
}
export interface Item {
  id: number
  value: number
}

export interface StackView {
  items: Item[]
  op: 'idle' | 'create' | 'call-push' | 'call-pop' | 'call-peek' | 'check' | 'push' | 'pop' | 'peek' | 'underflow' | 'done'
  /** Value being passed to push() while it is in flight. */
  incoming: number | null
  /** Block that just left the stack (pop). */
  popped: Item | null
  /** Block being inspected (peek). */
  peeked: number | null
  /** Largest size reached over the whole run; sizes the well. */
  maxSize: number
}

const HEAD = [
  'class Stack:',
  '    def __init__(self):',
  '        self.items = []',
  '',
  '    def push(self, x):',
  '        self.items.append(x)',
  '',
  '    def pop(self):',
  '        if not self.items:',
  '            return None',
  '        return self.items.pop()',
  '',
  '    def peek(self):',
  '        if not self.items:',
  '            return None',
  '        return self.items[-1]',
  '',
  '',
  'def demo():',
  '    s = Stack()',
]
const L = { init: 3, push: 6, popCheck: 9, popNone: 10, popOk: 11, peekCheck: 14, peekNone: 15, peekOk: 16, make: 20 }

/** Mirrors the Python above, one step per executed line. */
export function buildStack(ops: Op[]): BuiltLesson<StackView> {
  const src = [...HEAD, ...ops.map((o) => `    s.${o.name}(${o.arg ?? ''})`), '    return s.items']
  const items: Item[] = []
  let nextId = 0
  let maxSize = 0
  const counts = { push: 0, pop: 0, peek: 0, underflow: 0 }

  // Pre-compute max size so the well is sized identically for every step.
  {
    let n = 0
    for (const o of ops) {
      if (o.name === 'push') n++
      else if (o.name === 'pop' && n > 0) n--
      maxSize = Math.max(maxSize, n)
    }
  }

  const steps: GStep<StackView>[] = []
  const push = (
    line: number,
    op: StackView['op'],
    explain: string,
    extra: Partial<Pick<StackView, 'incoming' | 'popped' | 'peeked'>> = {},
    x: number | null = null,
    returned: number | string | null = null,
  ) => {
    const view: StackView = {
      items: items.map((i) => ({ ...i })),
      op,
      incoming: extra.incoming ?? null,
      popped: extra.popped ?? null,
      peeked: extra.peeked ?? null,
      maxSize,
    }
    steps.push({
      line,
      op,
      explain,
      vars: { size: items.length, top: items.length ? items[items.length - 1].value : null, x, returned },
      strip: { label: 'items (bottom to top)', cells: items.map((i) => i.value), hot: items.length ? [items.length - 1] : [] },
      view,
    })
  }

  push(L.make, 'create', 'Calling Stack() runs __init__ on a new object.')
  push(L.init, 'create', 'self.items = []: the stack starts empty. The end of this list is the top.')

  ops.forEach((o, k) => {
    const line = HEAD.length + 1 + k
    if (o.name === 'push') {
      push(line, 'call-push', `s.push(${o.arg}): the value ${o.arg} is handed to push().`, { incoming: o.arg! }, o.arg!)
      items.push({ id: nextId++, value: o.arg! })
      counts.push++
      push(L.push, 'push', `items.append(${o.arg}) places ${o.arg} on top. The stack now holds ${items.length}.`, {}, o.arg!)
    } else if (o.name === 'pop') {
      push(line, 'call-pop', 's.pop(): remove the top element, if there is one.')
      const empty = items.length === 0
      push(L.popCheck, 'check', empty ? 'not self.items is True: the stack is empty.' : `not self.items is False: the stack has ${items.length} element${items.length === 1 ? '' : 's'}.`)
      if (empty) {
        counts.underflow++
        push(L.popNone, 'underflow', 'Return None. Popping an empty stack is underflow, so nothing is removed.', {}, null, 'None')
      } else {
        const top = items.pop()!
        counts.pop++
        push(L.popOk, 'pop', `items.pop() removes and returns ${top.value}, the most recently pushed value.`, { popped: top }, null, top.value)
      }
    } else {
      push(line, 'call-peek', 's.peek(): read the top element without removing it.')
      const empty = items.length === 0
      push(L.peekCheck, 'check', empty ? 'not self.items is True: the stack is empty.' : `not self.items is False: there is a top element to read.`)
      if (empty) {
        counts.underflow++
        push(L.peekNone, 'underflow', 'Return None. An empty stack has no top to peek at.', {}, null, 'None')
      } else {
        const top = items[items.length - 1]
        counts.peek++
        push(L.peekOk, 'peek', `items[-1] reads ${top.value}. The stack is unchanged.`, { peeked: top.id }, null, top.value)
      }
    }
  })
  push(src.length, 'done', `Return s.items = [${items.map((i) => i.value).join(', ')}].`)

  return {
    lines: src.map((text, k): CodeLine => ({ n: k + 1, text })),
    steps,
    stats: [
      { label: 'operations', value: ops.length },
      { label: 'pushes', value: counts.push },
      { label: 'successful pops', value: counts.pop },
      { label: 'peeks', value: counts.peek },
      { label: 'underflows', value: counts.underflow },
      { label: 'max size', value: maxSize },
    ],
    legend: [
      { color: '#6f7a8c', label: 'Stored' },
      { color: '#2F8DF0', label: 'Pushed' },
      { color: '#ffb020', label: 'Popped' },
      { color: '#2ee59d', label: 'Peeked' },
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
