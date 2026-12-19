import type { InputValues, LessonDef, Question } from './types'
import { buildStack, type StackView } from '../engines/algorithms/stacks/stack'
import { StackScene, STACK, stackSlots } from '../components/visualization/scenes/StackScene'
import { opsFrom, parseOps } from './util'

function build(values: InputValues) {
  const ops = parseOps(opsFrom(values, 'ops'), ['push', 'pop', 'peek'], ['push'])
  const b = buildStack(ops)
  const maxSize = b.steps[0].view.maxSize
  const H = stackSlots(maxSize) * (STACK.h + STACK.gap)
  return { ...b, frame: { width: 9, height: H + 3, center: [0, H / 2 - 0.4, 0] as [number, number, number] } }
}

const inputs: LessonDef['inputs'] = [{ id: 'ops', kind: 'ops', label: 'Operations', allowed: ['push', 'pop', 'peek'], help: 'Comma-separated: push 5, pop, peek' }]

const shared = {
  inputs,
  build,
  Scene: StackScene,
  elevation: 0.32,
  complexity: {
    rows: [
      ['push', 'O(1)', 'list.append adds at the end (amortized constant time).'],
      ['pop', 'O(1)', 'list.pop() removes from the end.'],
      ['peek', 'O(1)', 'items[-1] reads the end.'],
      ['Space', 'O(n)', 'One slot per stored element.'],
    ] as [string, string, string][],
    notes: ['All three operations touch only the end of the list, so none of them depends on how many items are stored.', 'Using the front of a list as the top would make push and pop O(n) because every element would shift.'],
  },
}

const lifo = {
  title: 'LIFO: last in, first out',
  body: ['A stack gives access to one end only, the top. The most recently pushed element is the first to be popped, like plates in a pile.'],
}

const q = (level: Question['level'], kind: Question['kind'], prompt: string, hint: string, answer: string): Question => ({ level, kind, prompt, hint, answer })

export const stackPushLesson: LessonDef<StackView> = {
  ...shared,
  id: 'stacks-push',
  title: 'Push',
  tagline: 'Place a new element on top of the stack.',
  defaults: { ops: 'push 4, push 9, push 2, push 7' },
  presets: [
    { label: 'Four pushes', values: { ops: 'push 4, push 9, push 2, push 7' } },
    { label: 'Eight pushes', values: { ops: 'push 1, push 2, push 3, push 4, push 5, push 6, push 7, push 8' } },
    { label: 'Repeated value', values: { ops: 'push 5, push 5, push 5' } },
  ],
  concept: {
    sections: [
      lifo,
      { title: 'What push does', body: ['push(x) adds x above every current element. The size grows by one and x becomes the new top.', 'In Python the list end is the top, so push is items.append(x). Appending is O(1) amortized: occasionally the list resizes, but averaged over many pushes the cost per push is constant.'] },
      { title: 'Why a stack exists', body: ['Whenever the most recent thing must be handled first, a stack fits: undo history, the function call stack, matching brackets, depth-first search.'] },
    ],
    approaches: [
      { name: 'Brute force: insert at the front', code: ['def push(items, x):', '    items.insert(0, x)'], complexity: 'O(n) per push', note: 'Every existing element shifts one place right.' },
      { name: 'Optimized: append at the end', code: ['def push(items, x):', '    items.append(x)'], complexity: 'O(1) amortized per push', note: 'Nothing moves. The end of the list is the top.' },
    ],
  },
  practice: [
    q('Easy', 'Dry run', 'Starting empty, apply push 3, push 8, push 1. What is the list and what is the top?', 'The newest value is last.', 'items = [3, 8, 1]; the top is 1.'),
    q('Easy', 'Conceptual', 'Why is the end of a Python list used as the top instead of the front?', 'Count how many elements move in each case.', 'Appending at the end moves nothing (O(1)). Inserting at index 0 shifts all n elements (O(n)).'),
    q('Medium', 'Coding', 'Write a Stack class whose push refuses to grow beyond a fixed capacity and returns False when full.', 'Compare len(items) with capacity before appending.', 'class BoundedStack:\n    def __init__(self, cap):\n        self.items, self.cap = [], cap\n    def push(self, x):\n        if len(self.items) >= self.cap:\n            return False\n        self.items.append(x)\n        return True'),
    q('Medium', 'Debugging', 'A push method does items = items + [x] instead of items.append(x). What goes wrong?', 'Does it change the stack object itself?', 'It creates a new list and rebinds the local name; the stack object still holds the old list, so nothing is pushed. It would also cost O(n) per push.'),
    q('Hard', 'Pattern', 'You must reverse a string using only push and pop. What is the algorithm?', 'What order do elements come out compared with the order they went in?', 'Push every character, then pop them all into a new string. LIFO order reverses the sequence. O(n) time and space.'),
    q('Medium', 'Interview', 'Why do we say list.append is O(1) "amortized" and not strictly O(1)?', 'What happens when the underlying array is full?', 'When capacity runs out Python allocates a larger block and copies everything, which is O(n). That happens rarely because capacity grows geometrically, so the average cost per append is constant.'),
  ],
}

export const stackPopLesson: LessonDef<StackView> = {
  ...shared,
  id: 'stacks-pop',
  title: 'Pop',
  tagline: 'Remove and return the top element, and handle an empty stack.',
  defaults: { ops: 'push 3, push 6, push 1, pop, pop, pop, pop' },
  presets: [
    { label: 'Pop until empty, then underflow', values: { ops: 'push 3, push 6, push 1, pop, pop, pop, pop' } },
    { label: 'Interleaved', values: { ops: 'push 5, push 8, pop, push 2, pop, pop' } },
    { label: 'Pop on empty', values: { ops: 'pop, pop' } },
  ],
  concept: {
    sections: [
      lifo,
      { title: 'What pop does', body: ['pop() removes the top element and returns it. The element below becomes the new top.', 'It reads the end of the list, so it is O(1). The stack must be checked first: popping an empty stack is called underflow.'] },
      { title: 'Handling underflow', body: ['list.pop() on an empty list raises IndexError. This lesson returns None instead, so you can watch the check (if not self.items) decide between the two return statements. Real code may raise an exception instead; either is fine as long as the caller knows which.'] },
    ],
    approaches: [
      { name: 'Brute force: remove from the front', code: ['def pop(items):', '    return items.pop(0)'], complexity: 'O(n) per pop', note: 'Every remaining element shifts left.' },
      { name: 'Optimized: remove from the end', code: ['def pop(items):', '    if not items:', '        return None', '    return items.pop()'], complexity: 'O(1) per pop', note: 'Only the last slot changes.' },
    ],
  },
  practice: [
    q('Easy', 'Dry run', 'push 4, push 7, push 2, pop, pop. What remains and what was returned?', 'Pop returns the newest remaining value each time.', 'Returned 2 then 7. items = [4].'),
    q('Easy', 'Conceptual', 'What is stack underflow?', 'Think about popping when nothing is stored.', 'Trying to pop (or peek) when the stack is empty. It needs an explicit check or an exception.'),
    q('Medium', 'Debugging', 'A pop() does value = self.items[-1] and returns it, without removing it. What is the bug?', 'Compare it with peek().', 'It behaves like peek: the stack never shrinks. Use self.items.pop().'),
    q('Medium', 'Coding', 'Write a function that pops k elements and returns them as a list, stopping early if the stack empties.', 'Loop while the stack is non-empty and fewer than k have been removed.', 'def pop_k(items, k):\n    out = []\n    while items and len(out) < k:\n        out.append(items.pop())\n    return out'),
    q('Hard', 'Pattern', 'Which kinds of problems pop elements until a condition holds?', 'Think about "next greater element" and bracket matching.', 'Monotonic-stack problems: pop while the top violates an ordering, then push. Each element is pushed and popped at most once, so the whole scan is O(n).'),
    q('Medium', 'Interview', 'Should pop() on an empty stack return None or raise an exception?', 'What if None is a legitimate stored value?', 'If None can be stored, returning None is ambiguous, so raising is safer. If the caller always checks emptiness first, returning a sentinel is acceptable. State the choice and document it.'),
  ],
}

export const stackPeekLesson: LessonDef<StackView> = {
  ...shared,
  id: 'stacks-peek',
  title: 'Peek',
  tagline: 'Read the top element without removing it.',
  defaults: { ops: 'push 8, push 5, peek, pop, peek' },
  presets: [
    { label: 'Peek then pop', values: { ops: 'push 8, push 5, peek, pop, peek' } },
    { label: 'Peek on empty', values: { ops: 'peek, push 1, peek' } },
    { label: 'Repeated peeks', values: { ops: 'push 9, push 4, peek, peek, peek' } },
  ],
  concept: {
    sections: [
      lifo,
      { title: 'What peek does', body: ['peek() returns the top element and leaves the stack unchanged. Calling it five times in a row returns the same value and changes nothing.', 'It reads items[-1], so it costs O(1).'] },
      { title: 'Where peek is used', body: ['Peek lets an algorithm decide before it commits to a pop. A monotonic stack peeks at the top, compares it with the new element, and pops only while the comparison says so. Bracket matching peeks to check that the opener matches the closer.'] },
    ],
    approaches: [
      { name: 'Brute force: pop then push back', code: ['def peek(items):', '    top = items.pop()', '    items.append(top)', '    return top'], complexity: 'O(1) but mutates twice', note: 'Correct for non-empty stacks, but it changes the stack temporarily and crashes on empty input.' },
      { name: 'Optimized: read without removing', code: ['def peek(items):', '    if not items:', '        return None', '    return items[-1]'], complexity: 'O(1)', note: 'No mutation. Handles empty stacks.' },
    ],
  },
  practice: [
    q('Easy', 'Dry run', 'push 6, push 2, peek, peek. What is returned and what is the size?', 'Peek does not remove anything.', 'Both peeks return 2. Size stays 2.'),
    q('Easy', 'Conceptual', 'How is peek different from pop?', 'Compare the size afterwards.', 'Both read the top, but pop removes it and peek leaves it in place.'),
    q('Medium', 'Debugging', 'peek() returns self.items[0]. Why is that wrong?', 'Which end is the top?', 'Index 0 is the bottom (the oldest element). The top is the last element, items[-1].'),
    q('Medium', 'Coding', 'Write is_valid_pair(stack, closer) that returns True if the top is the matching opener for closer (")" matches "(" etc.) without modifying the stack.', 'Use a dict from closer to opener and peek.', 'def is_valid_pair(stack, closer):\n    pairs = {")": "(", "]": "[", "}": "{"}\n    return bool(stack) and stack[-1] == pairs[closer]'),
    q('Hard', 'Pattern', 'Implement a min-stack whose get_min() is O(1). What extra information do you store?', 'Each element could remember the minimum at the time it was pushed.', 'Keep a second stack (or store pairs) holding the running minimum. push appends min(x, current_min); pop removes from both; get_min peeks the second stack.'),
    q('Medium', 'Interview', 'Why might you prefer peek over pop-and-push-back?', 'Think about cost, clarity and failure on empty stacks.', 'Peek does not mutate, is clearer, and cannot corrupt state if an error occurs between the pop and the push.'),
  ],
}
