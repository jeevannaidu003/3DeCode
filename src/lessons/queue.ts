import type { LessonDef } from './types'
import { buildQueue, type QueueView } from '../engines/algorithms/queues/queue'
import { QueueScene, QUEUE, queueSlots } from '../components/visualization/scenes/QueueScene'
import { opsFrom, parseOps } from './util'

export const queueLesson: LessonDef<QueueView> = {
  id: 'queues-enqueue-and-dequeue',
  title: 'Enqueue and Dequeue',
  tagline: 'Add at the rear, remove from the front: first in, first out.',
  inputs: [{ id: 'ops', kind: 'ops', label: 'Operations', allowed: ['enqueue', 'dequeue', 'front'], help: 'Comma-separated: enqueue 5, dequeue, front' }],
  defaults: { ops: 'enqueue 4, enqueue 9, enqueue 2, dequeue, front, enqueue 7, dequeue' },
  presets: [
    { label: 'Mixed operations', values: { ops: 'enqueue 4, enqueue 9, enqueue 2, dequeue, front, enqueue 7, dequeue' } },
    { label: 'Fill then drain', values: { ops: 'enqueue 1, enqueue 2, enqueue 3, enqueue 4, dequeue, dequeue, dequeue, dequeue' } },
    { label: 'Underflow', values: { ops: 'dequeue, front, enqueue 6, dequeue, dequeue' } },
  ],
  build(values) {
    const ops = parseOps(opsFrom(values, 'ops'), ['enqueue', 'dequeue', 'front'], ['enqueue'])
    const b = buildQueue(ops)
    const L = queueSlots(b.steps[0].view.maxSize) * QUEUE.pitch
    return { ...b, frame: { width: L + 7, height: 5.5, center: [0, 0.6, 0] } }
  },
  Scene: QueueScene,
  elevation: 0.55,
  concept: {
    sections: [
      { title: 'Concept', body: ['A queue serves elements in the order they arrived. enqueue(x) puts x at the rear. dequeue() removes and returns the element at the front, the one that has waited longest. front() reads the front without removing it.'] },
      { title: 'Intuition', body: ['A checkout line: people join at the back and are served from the front. Anything that must be processed fairly in arrival order, such as print jobs, task schedulers and breadth-first search, is a queue.'] },
      { title: 'Why not a plain list?', body: ['list.pop(0) removes the first element but shifts every other element one place left, so each dequeue costs O(n). collections.deque is built as a linked sequence of blocks, so popleft() is O(1). The simulation uses deque for that reason.'] },
      { title: 'Underflow', body: ['Dequeuing or reading the front of an empty queue has nothing to return. This lesson returns None and shows the check on the code line.'] },
    ],
    approaches: [
      { name: 'Brute force: list with pop(0)', code: ['class Queue:', '    def __init__(self):', '        self.items = []', '    def enqueue(self, x):', '        self.items.append(x)', '    def dequeue(self):', '        return self.items.pop(0)'], complexity: 'enqueue O(1), dequeue O(n)', note: 'Every dequeue shifts all remaining elements.' },
      { name: 'Optimized: deque', code: ['from collections import deque', '', 'class Queue:', '    def __init__(self):', '        self.items = deque()', '    def enqueue(self, x):', '        self.items.append(x)', '    def dequeue(self):', '        return self.items.popleft()'], complexity: 'enqueue O(1), dequeue O(1)', note: 'Both ends are constant time.' },
    ],
  },
  complexity: {
    rows: [
      ['enqueue', 'O(1)', 'deque.append adds at the right end.'],
      ['dequeue', 'O(1)', 'deque.popleft removes from the left end.'],
      ['front', 'O(1)', 'items[0] reads the left end.'],
      ['Space', 'O(n)', 'One slot per stored element.'],
    ],
    notes: ['With a plain list and pop(0), dequeue becomes O(n). That difference matters inside BFS, which dequeues once per node.'],
  },
  practice: [
    { level: 'Easy', kind: 'Dry run', prompt: 'enqueue 3, enqueue 8, enqueue 1, dequeue, enqueue 5. List the queue from front to rear.', hint: 'The first dequeue removes the oldest element.', answer: 'After the three enqueues: [3, 8, 1]. dequeue removes 3: [8, 1]. enqueue 5: [8, 1, 5].' },
    { level: 'Easy', kind: 'Conceptual', prompt: 'How does FIFO differ from LIFO?', hint: 'Which element leaves first?', answer: 'FIFO (queue) removes the oldest element first. LIFO (stack) removes the newest first.' },
    { level: 'Medium', kind: 'Debugging', prompt: 'A queue built on a list uses items.pop() for dequeue. What behaviour do you get?', hint: 'Which end does pop() remove from?', answer: 'pop() removes the last element, so the structure behaves like a stack, not a queue. Use popleft() on a deque, or pop(0) on a list (slower).' },
    { level: 'Medium', kind: 'Coding', prompt: 'Implement a queue with two stacks (lists) so that dequeue is amortized O(1).', hint: 'Keep an in-stack and an out-stack. Refill the out-stack only when it is empty.', answer: 'class Q:\n    def __init__(self):\n        self.inn, self.out = [], []\n    def enqueue(self, x):\n        self.inn.append(x)\n    def dequeue(self):\n        if not self.out:\n            while self.inn:\n                self.out.append(self.inn.pop())\n        return self.out.pop() if self.out else None' },
    { level: 'Hard', kind: 'Pattern', prompt: 'Which traversal uses a queue, and why does that give shortest paths in an unweighted graph?', hint: 'Nodes are processed in the order they were discovered.', answer: 'Breadth-first search. The queue processes all nodes at distance d before any at distance d+1, so the first time a node is reached is along a shortest path.' },
    { level: 'Medium', kind: 'Interview', prompt: 'Why is collections.deque preferred over list for a queue?', hint: 'Count how many elements move on popleft vs pop(0).', answer: 'deque.popleft() is O(1); list.pop(0) is O(n) because every later element shifts left. For n dequeues that is O(n) versus O(n²).' },
  ],
}
