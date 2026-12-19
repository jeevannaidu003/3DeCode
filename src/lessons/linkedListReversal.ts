import type { LessonDef } from './types'
import { buildReverse, type LLView } from '../engines/algorithms/linkedlists/reverse'
import { LinkedListScene, LL } from '../components/visualization/scenes/LinkedListScene'
import { arrayFrom } from './util'

export const reverseLesson: LessonDef<LLView> = {
  id: 'linked-lists-reversal',
  title: 'Reversal',
  tagline: 'Flip every next pointer in place using prev, curr and nxt.',
  inputs: [{ id: 'arr', kind: 'array', label: 'List values (head first)', min: 2, max: 8 }],
  defaults: { arr: [1, 2, 3, 4, 5] },
  presets: [
    { label: 'Five nodes', values: { arr: [1, 2, 3, 4, 5] } },
    { label: 'Two nodes', values: { arr: [7, 3] } },
    { label: 'Eight nodes', values: { arr: [10, 20, 30, 40, 50, 60, 70, 80] } },
    { label: 'Repeated values', values: { arr: [4, 4, 9, 4] } },
  ],
  build(values) {
    const v = arrayFrom(values, 'arr')
    const b = buildReverse(v)
    return { ...b, frame: { width: (v.length + 2) * LL.pitch + 2, height: 4.6, center: [0, 0.5, 0] } }
  },
  Scene: LinkedListScene,
  elevation: 0.62,
  concept: {
    sections: [
      { title: 'Concept', body: ['A singly linked list stores each value in a node that points to the next one. Reversing it means making every node point to its predecessor instead, so the old tail becomes the head.', 'No values move. Only the next references change.'] },
      { title: 'The three pointers', body: ['prev is the head of the part already reversed (None at the start). curr is the node being processed. nxt remembers curr.next before it is overwritten.', 'Each loop does four things in order: save nxt, point curr back at prev, move prev forward to curr, move curr forward to nxt.'] },
      { title: 'Why save nxt first', body: ['Writing curr.next = prev destroys the only reference to the rest of the list. Saving nxt = curr.next beforehand keeps the remainder reachable. Swapping the order of these two lines loses every node after curr.'] },
      { title: 'Edge cases', body: ['An empty list and a one-node list are already reversed: the loop either does not run or runs once and returns the same node. The old head ends up pointing to None, which becomes the new tail.'] },
    ],
    approaches: [
      { name: 'Brute force: copy values, reverse, write back', code: ['def reverse(head):', '    vals = []', '    node = head', '    while node:', '        vals.append(node.val)', '        node = node.next', '    vals.reverse()', '    node = head', '    for v in vals:', '        node.val = v', '        node = node.next', '    return head'], complexity: 'O(n) time, O(n) extra space', note: 'Needs an auxiliary list and overwrites every value.' },
      { name: 'Optimized: in-place pointer reversal', code: ['def reverse(head):', '    prev, curr = None, head', '    while curr:', '        curr.next, prev, curr = prev, curr, curr.next', '    return prev'], complexity: 'O(n) time, O(1) extra space', note: 'The one-line tuple assignment is the same four steps; the simulation uses the explicit version.' },
    ],
  },
  complexity: {
    rows: [
      ['Time', 'O(n)', 'Each node is visited and rewired once.'],
      ['Space', 'O(1)', 'Only three pointers, regardless of length.'],
      ['Pointer writes', 'n', 'One curr.next assignment per node.'],
    ],
    notes: ['A recursive version also runs in O(n) time but uses O(n) call-stack space.'],
  },
  practice: [
    { level: 'Easy', kind: 'Dry run', prompt: 'List 1 → 2 → 3. Write prev, curr, nxt after each loop iteration.', hint: 'prev starts as None and curr as the head.', answer: 'Start: prev=None, curr=1. Iter 1: nxt=2, 1.next=None, prev=1, curr=2. Iter 2: nxt=3, 2.next=1, prev=2, curr=3. Iter 3: nxt=None, 3.next=2, prev=3, curr=None. Return 3: 3 → 2 → 1.' },
    { level: 'Easy', kind: 'Conceptual', prompt: 'Why must you save curr.next before setting curr.next = prev?', hint: 'What is the only reference to the rest of the list?', answer: 'curr.next is the only link to the remaining nodes. Overwriting it first leaves them unreachable, so the list is truncated.' },
    { level: 'Medium', kind: 'Debugging', prompt: 'A version returns curr instead of prev. What does the caller get?', hint: 'What is curr when the loop ends?', answer: 'The loop ends when curr is None, so the function returns None. The new head is prev.' },
    { level: 'Medium', kind: 'Coding', prompt: 'Reverse only the first k nodes of a list and keep the rest attached.', hint: 'Run the same loop k times, then connect the old head to the node left in curr.', answer: 'def reverse_first_k(head, k):\n    prev, curr = None, head\n    for _ in range(k):\n        if not curr:\n            break\n        nxt = curr.next\n        curr.next = prev\n        prev, curr = curr, nxt\n    head.next = curr\n    return prev' },
    { level: 'Hard', kind: 'Pattern', prompt: 'How does reversal help check whether a linked list is a palindrome in O(1) extra space?', hint: 'Find the middle with fast and slow pointers.', answer: 'Find the middle, reverse the second half in place, then compare it with the first half node by node. Optionally reverse it back to restore the list. O(n) time, O(1) space.' },
    { level: 'Medium', kind: 'Interview', prompt: 'Write the recursive version and state its space complexity.', hint: 'Reverse the rest first, then fix the pointer of the current node.', answer: 'def reverse(head):\n    if not head or not head.next:\n        return head\n    new_head = reverse(head.next)\n    head.next.next = head\n    head.next = None\n    return new_head\nTime O(n); space O(n) for the call stack.' },
  ],
}
