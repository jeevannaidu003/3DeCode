import type { LessonDef, Question } from './types'
import { buildDeletion, buildInsertion, buildLinearSearch, buildReversal, buildTraversal, type ArrView } from '../engines/algorithms/arrays/arrays'
import { MemoryRailScene } from '../components/visualization/scenes/MemoryRailScene'
import { arrayFrom, numberFrom } from './util'

const frameFor = (cap: number) => ({ width: Math.max(cap, 4) * 1.3 + 5, height: 4.4, center: [0, 0.9, 0] as [number, number, number] })
const ELEV = 0.62

const ARR = (min: number, max: number, label = 'Array') => ({ id: 'arr', kind: 'array' as const, label, min, max })
const BASE = [7, 3, 9, 4, 12, 6]

const memoryConcept = (extra: { title: string; body: string[] }[]) => [
  {
    title: 'Concept',
    body: [
      'An array stores its elements in one unbroken block of memory. Element i lives at base address + i * element size, so the computer reaches any index with one multiplication and one addition.',
      'Python lists work the same way for this purpose: a list keeps its references side by side in memory, which is why arr[i] costs O(1) whatever i is.',
    ],
  },
  ...extra,
]

/* ---------------------------------------------------------------- traversal */
export const arrayTraversalLesson: LessonDef<ArrView> = {
  id: 'arrays-traversal',
  title: 'Traversal',
  tagline: 'Visit every cell once, carrying a running sum and the largest value seen so far.',
  inputs: [ARR(1, 12)],
  defaults: { arr: BASE },
  presets: [
    { label: 'Mixed values', values: { arr: BASE } },
    { label: 'Ascending', values: { arr: [1, 2, 3, 4, 5, 6, 7] } },
    { label: 'Descending', values: { arr: [9, 8, 7, 6, 5] } },
    { label: 'Negative values', values: { arr: [-4, -9, -1, -7] } },
    { label: 'Single element', values: { arr: [42] } },
  ],
  build: (v) => ({ ...buildTraversal(arrayFrom(v, 'arr')), frame: frameFor(arrayFrom(v, 'arr').length) }),
  Scene: MemoryRailScene,
  elevation: ELEV,
  concept: {
    sections: memoryConcept([
      { title: 'Intuition', body: ['Think of a row of numbered lockers. Opening locker 5 does not require opening lockers 0 to 4, but reading every locker means opening them one at a time. Traversal is that walk, and most array algorithms are a traversal with a small piece of state carried along.'] },
      { title: 'What the code carries', body: ['total accumulates every value. largest starts as arr[0] and is replaced whenever a bigger value appears. After the loop, both answers are ready, so a single pass computes two results.', 'Starting largest at 0 instead of arr[0] would give a wrong answer for an all-negative array.'] },
    ]),
    approaches: [
      { name: 'Brute force: two separate passes', code: ['def traverse_two_passes(arr):', '    total = 0', '    for x in arr:', '        total += x', '    largest = arr[0]', '    for x in arr:', '        if x > largest:', '            largest = x', '    return total, largest'], complexity: 'O(n) time, O(1) space', note: 'Correct, but reads every element twice.' },
      { name: 'Optimized: one pass', code: ['def traverse(arr):', '    total = 0', '    largest = arr[0]', '    for i in range(len(arr)):', '        total += arr[i]', '        if arr[i] > largest:', '            largest = arr[i]', '    return total, largest'], complexity: 'O(n) time, O(1) space', note: 'Same big-O, half the reads. This is the version in the lab.' },
    ],
  },
  complexity: { rows: [['Time', 'O(n)', 'Each element is read a constant number of times.'], ['Space', 'O(1)', 'Only total, largest and i are stored.'], ['Reading one index', 'O(1)', 'Address = base + i * size.']], notes: ['Every array algorithm that must look at all inputs is at least O(n).'] },
  practice: [
    { level: 'Easy', kind: 'Conceptual', prompt: 'Why is arr[1000000] as fast to read as arr[0]?', hint: 'Think about how the address is computed.', answer: 'The address is base + index * element size. That is one multiplication and one addition no matter how large the index is.' },
    { level: 'Easy', kind: 'Dry run', prompt: 'arr = [3, 8, 2]. Give total and largest after each iteration.', hint: 'largest starts as arr[0] = 3.', answer: 'i=0: total=3, largest=3. i=1: total=11, largest=8. i=2: total=13, largest=8. Return (13, 8).' },
    { level: 'Easy', kind: 'Debugging', prompt: 'A version starts with largest = 0. Give an input where it returns the wrong answer.', hint: 'Try only negative numbers.', answer: 'arr = [-5, -2]: no element is greater than 0, so it returns 0, which is not even in the array. Start with arr[0].' },
    { level: 'Medium', kind: 'Coding', prompt: 'Return the second largest distinct value, or None if there is none, in one pass.', hint: 'Track both the largest and the second largest.', answer: 'def second(arr):\n    a = b = None\n    for x in arr:\n        if a is None or x > a:\n            if a is not None and x != a:\n                b = a\n            a = x\n        elif x != a and (b is None or x > b):\n            b = x\n    return b' },
    { level: 'Medium', kind: 'Pattern', prompt: 'How do you compute the average and the number of elements above the average?', hint: 'Does the second answer depend on the first?', answer: 'It does, so you need two passes: one for the sum (average = total / n), one to count values greater than it. Two O(n) passes are still O(n).' },
    { level: 'Medium', kind: 'Interview', prompt: 'Is looping with range(len(arr)) or for x in arr better in Python?', hint: 'When do you need the index?', answer: 'for x in arr is shorter and less error-prone when only the value matters. Use enumerate(arr) or range(len(arr)) when the index is needed. Both are O(n).' },
  ] satisfies Question[],
}

/* ------------------------------------------------------------ linear search */
export const arraySearchLesson: LessonDef<ArrView> = {
  id: 'arrays-searching',
  title: 'Searching',
  tagline: 'Check cells from the left until the target appears or the array ends.',
  inputs: [ARR(1, 12), { id: 'target', kind: 'number', label: 'Target', min: -999, max: 999 }],
  defaults: { arr: BASE, target: 4 },
  presets: [
    { label: 'Found in the middle', values: { arr: BASE, target: 4 } },
    { label: 'First element', values: { arr: BASE, target: 7 } },
    { label: 'Last element', values: { arr: BASE, target: 6 } },
    { label: 'Not present', values: { arr: BASE, target: 99 } },
    { label: 'Duplicates', values: { arr: [5, 2, 5, 8, 5], target: 5 } },
  ],
  build: (v) => ({ ...buildLinearSearch(arrayFrom(v, 'arr'), numberFrom(v, 'target')), frame: frameFor(arrayFrom(v, 'arr').length) }),
  Scene: MemoryRailScene,
  elevation: ELEV,
  concept: {
    sections: memoryConcept([
      { title: 'Intuition', body: ['With no ordering to rely on, the only way to find a value is to look. Linear search checks index 0, then 1, then 2, and stops the moment it sees the target. If it reaches the end, the target is absent.'] },
      { title: 'Best, worst and average', body: ['Best case: the target is first, one comparison. Worst case: the target is last or missing, n comparisons. On average, if every position is equally likely, about n / 2.', 'With duplicates, this version returns the first matching index because it stops at the first match.'] },
    ]),
    approaches: [
      { name: 'Brute force: linear search', code: ['def linear_search(arr, target):', '    for i in range(len(arr)):', '        if arr[i] == target:', '            return i', '    return -1'], complexity: 'O(n) time, O(1) space', note: 'Works on any array, sorted or not.' },
      { name: 'Optimized: binary search (sorted input)', code: ['def binary_search(arr, target):', '    low, high = 0, len(arr) - 1', '    while low <= high:', '        mid = (low + high) // 2', '        if arr[mid] == target:', '            return mid', '        if arr[mid] < target:', '            low = mid + 1', '        else:', '            high = mid - 1', '    return -1'], complexity: 'O(log n) time, O(1) space', note: 'Needs a sorted array. See the Binary Search lesson.' },
    ],
  },
  complexity: { rows: [['Best case', 'O(1)', 'Target at index 0.'], ['Average case', 'O(n)', 'About n / 2 comparisons.'], ['Worst case', 'O(n)', 'Target last or absent: n comparisons.'], ['Space', 'O(1)', 'Only i is stored.']], notes: ['If you search the same array many times, sort once or build a set or dict: lookups then cost O(log n) or O(1).'] },
  practice: [
    { level: 'Easy', kind: 'Conceptual', prompt: 'Why can linear search not stop early when the target is absent?', hint: 'What would let you rule out the remaining cells?', answer: 'Without ordering, any unchecked cell might hold the target, so every cell must be checked before returning -1.' },
    { level: 'Easy', kind: 'Dry run', prompt: 'arr = [5, 2, 5, 8], target = 5. What is returned and how many comparisons happen?', hint: 'It stops at the first match.', answer: 'It returns 0 after 1 comparison.' },
    { level: 'Easy', kind: 'Coding', prompt: 'Return the index of the LAST occurrence of target, or -1.', hint: 'Scan from the right, or remember the latest match.', answer: 'def last(arr, t):\n    for i in range(len(arr) - 1, -1, -1):\n        if arr[i] == t:\n            return i\n    return -1' },
    { level: 'Medium', kind: 'Coding', prompt: 'Return all indices where target appears.', hint: 'Do not return on the first match.', answer: 'def all_idx(arr, t):\n    out = []\n    for i, x in enumerate(arr):\n        if x == t:\n            out.append(i)\n    return out' },
    { level: 'Medium', kind: 'Pattern', prompt: 'You will answer 100,000 membership queries on a fixed array of 100,000 numbers. What do you do instead?', hint: '100,000 times O(n) is 10 billion steps.', answer: 'Build a set once in O(n), then each query is O(1) on average. Or sort once and use binary search at O(log n) per query.' },
    { level: 'Hard', kind: 'Interview', prompt: 'Prove linear search needs n comparisons in the worst case for ANY algorithm on an unsorted array.', hint: 'Suppose an algorithm skips one cell.', answer: 'If an algorithm never reads some cell, an adversary can put the target exactly there, and the algorithm answers wrongly. So every cell must be read in the worst case: n comparisons.' },
  ],
}

/* ---------------------------------------------------------------- insertion */
export const arrayInsertionLesson: LessonDef<ArrView> = {
  id: 'arrays-insertion',
  title: 'Insertion',
  tagline: 'Open a gap by shifting every later element one slot right, then write the new value.',
  inputs: [ARR(1, 11), { id: 'index', kind: 'number', label: 'Index (clamped to 0..length)', min: 0, max: 99 }, { id: 'value', kind: 'number', label: 'Value', min: -999, max: 999 }],
  defaults: { arr: BASE, index: 2, value: 50 },
  presets: [
    { label: 'Insert in the middle', values: { arr: BASE, index: 2, value: 50 } },
    { label: 'Insert at the front (worst case)', values: { arr: BASE, index: 0, value: 50 } },
    { label: 'Insert at the end (best case)', values: { arr: BASE, index: 6, value: 50 } },
    { label: 'Single element', values: { arr: [8], index: 0, value: 1 } },
  ],
  build: (v) => {
    const a = arrayFrom(v, 'arr')
    return { ...buildInsertion(a, numberFrom(v, 'index'), numberFrom(v, 'value')), frame: frameFor(a.length + 1) }
  },
  Scene: MemoryRailScene,
  elevation: ELEV,
  concept: {
    sections: memoryConcept([
      { title: 'Intuition', body: ['Cells sit shoulder to shoulder, so there is no spare slot in the middle. To insert at index k, every element from k onward must move one place right. Imagine seating a new guest in the middle of a full row of chairs: everyone to the right shuffles over.'] },
      { title: 'Why the loop runs backwards', body: ['Copying from the left would overwrite arr[k+1] before it was moved. Starting at the new empty slot and copying arr[i-1] into arr[i] means each value is copied before anything overwrites it.', 'After each shift you briefly see a value twice. That is not a bug: the old copy is overwritten later by the next step or by the final write.'] },
      { title: 'Cost', body: ['The number of shifts is n - index. Inserting at the front moves everything (O(n)); inserting at the end moves nothing (O(1)). This lab clamps index into 0..length so out-of-range input stays valid.'] },
    ]),
    approaches: [
      { name: 'Brute force: build a new list', code: ['def insert_copy(arr, index, value):', '    out = []', '    for i in range(len(arr) + 1):', '        if i < index:', '            out.append(arr[i])', '        elif i == index:', '            out.append(value)', '        else:', '            out.append(arr[i - 1])', '    return out'], complexity: 'O(n) time, O(n) extra space', note: 'Simple, but allocates a whole new array.' },
      { name: 'Optimized: shift in place', code: ['def insert_at(arr, index, value):', '    arr.append(None)', '    i = len(arr) - 1', '    while i > index:', '        arr[i] = arr[i - 1]', '        i -= 1', '    arr[index] = value', '    return arr'], complexity: 'O(n) time, O(1) extra space', note: 'What the lab shows. Python offers arr.insert(index, value), which does this shifting in C.' },
    ],
  },
  complexity: { rows: [['Insert at end', 'O(1)', 'No elements shift (amortised for a dynamic array).'], ['Insert at index k', 'O(n - k)', 'n - k elements shift right.'], ['Insert at front', 'O(n)', 'Every element shifts.'], ['Extra space', 'O(1)', 'One slot plus i.']], notes: ['If you insert at the front often, a deque or linked list avoids the shifting.'] },
  practice: [
    { level: 'Easy', kind: 'Conceptual', prompt: 'Why does inserting at the end cost O(1) but at the front O(n)?', hint: 'Count how many elements must move.', answer: 'At the end nothing sits to the right of the new slot, so zero shifts. At the front all n elements shift one place right.' },
    { level: 'Easy', kind: 'Dry run', prompt: 'arr = [1, 2, 3], insert 9 at index 1. List the array after each assignment inside the loop.', hint: 'After append the array is [1, 2, 3, None].', answer: 'i=3: arr[3]=arr[2] gives [1,2,3,3]. i=2: arr[2]=arr[1] gives [1,2,2,3]. i=1 stops the loop. arr[1]=9 gives [1,9,2,3].' },
    { level: 'Medium', kind: 'Debugging', prompt: 'A version shifts left to right: for i in range(index, n): arr[i+1] = arr[i], on [1, 2, 3, 0] with n = 3 and index 0. What does the array become?', hint: 'Trace each assignment.', answer: 'arr[1] = arr[0] gives [1,1,3,0]; arr[2] = arr[1] gives [1,1,1,0]; arr[3] = arr[2] gives [1,1,1,1]. Copying left to right overwrites values before they are moved. Go right to left.' },
    { level: 'Medium', kind: 'Coding', prompt: 'Insert a value into an already SORTED array so it stays sorted.', hint: 'Find the first element greater than value, then insert there.', answer: 'def sorted_insert(arr, v):\n    i = 0\n    while i < len(arr) and arr[i] < v:\n        i += 1\n    arr.insert(i, v)\n    return arr' },
    { level: 'Medium', kind: 'Pattern', prompt: 'Python lists grow with append in O(1) on average. How, if growing needs a bigger block?', hint: 'Capacity grows by a factor, not by one.', answer: 'The list over-allocates. When full it allocates a larger block (growth by a constant factor), copies once, and the next many appends are free. The copy cost is spread over many appends: amortised O(1).' },
    { level: 'Hard', kind: 'Interview', prompt: 'You must insert at the front of a million-element collection ten thousand times. What structure do you use?', hint: 'Which structure avoids shifting?', answer: 'collections.deque supports appendleft in O(1). A plain list would shift a million elements each time (about 10^10 moves).' },
  ],
}

/* ----------------------------------------------------------------- deletion */
export const arrayDeletionLesson: LessonDef<ArrView> = {
  id: 'arrays-deletion',
  title: 'Deletion',
  tagline: 'Close the gap by shifting every later element one slot left, then drop the spare last cell.',
  inputs: [ARR(1, 12), { id: 'index', kind: 'number', label: 'Index (clamped to 0..length-1)', min: 0, max: 99 }],
  defaults: { arr: BASE, index: 1 },
  presets: [
    { label: 'Delete near the front', values: { arr: BASE, index: 1 } },
    { label: 'Delete the first (worst case)', values: { arr: BASE, index: 0 } },
    { label: 'Delete the last (best case)', values: { arr: BASE, index: 5 } },
    { label: 'Single element', values: { arr: [8], index: 0 } },
  ],
  build: (v) => {
    const a = arrayFrom(v, 'arr')
    return { ...buildDeletion(a, numberFrom(v, 'index')), frame: frameFor(a.length) }
  },
  Scene: MemoryRailScene,
  elevation: ELEV,
  concept: {
    sections: memoryConcept([
      { title: 'Intuition', body: ['Removing a book from the middle of a full shelf leaves a gap. The books to its right slide left to close it. In memory that slide is a copy: arr[i] = arr[i + 1], moving left to right so that each value is read before it is overwritten.'] },
      { title: 'The leftover cell', body: ['After the loop the last two cells hold the same value, because the final element was copied left but never cleared. arr.pop() removes that duplicate, shrinking the length by one.'] },
      { title: 'Cost', body: ['Deleting index k shifts n - 1 - k elements. Deleting the last element shifts nothing (O(1)); deleting the first shifts everything (O(n)). The lab clamps the index into 0..length-1.'] },
    ]),
    approaches: [
      { name: 'Brute force: build a new list', code: ['def delete_copy(arr, index):', '    out = []', '    for i in range(len(arr)):', '        if i != index:', '            out.append(arr[i])', '    return out'], complexity: 'O(n) time, O(n) extra space', note: 'Allocates a second array.' },
      { name: 'Optimized: shift in place', code: ['def delete_at(arr, index):', '    removed = arr[index]', '    for i in range(index, len(arr) - 1):', '        arr[i] = arr[i + 1]', '    arr.pop()', '    return removed'], complexity: 'O(n) time, O(1) extra space', note: 'What the lab shows. Python has del arr[index] and arr.pop(index).' },
    ],
  },
  complexity: { rows: [['Delete last', 'O(1)', 'Nothing shifts.'], ['Delete index k', 'O(n - 1 - k)', 'Elements after k shift left.'], ['Delete first', 'O(n)', 'Everything shifts.'], ['Extra space', 'O(1)', 'One saved value.']], notes: ['If order does not matter, swap the doomed element with the last one and pop: O(1).'] },
  practice: [
    { level: 'Easy', kind: 'Conceptual', prompt: 'Why must the deletion loop run left to right, unlike insertion?', hint: 'Which value would be overwritten first?', answer: 'Each step copies arr[i + 1] into arr[i], overwriting the slot to the left, whose value is no longer needed. Going left to right never overwrites a value that has not yet been copied.' },
    { level: 'Easy', kind: 'Dry run', prompt: 'arr = [4, 5, 6, 7], delete index 1. Show the array after each assignment and after pop.', hint: 'The loop runs for i = 1 and i = 2.', answer: 'i=1: [4,6,6,7]. i=2: [4,6,7,7]. pop: [4,6,7]. Returns 5.' },
    { level: 'Medium', kind: 'Coding', prompt: 'Delete an element in O(1) when order does not matter.', hint: 'Overwrite it with the last element.', answer: 'def fast_delete(arr, i):\n    arr[i] = arr[-1]\n    arr.pop()' },
    { level: 'Medium', kind: 'Coding', prompt: 'Remove every occurrence of val in place in O(n), returning the new length.', hint: 'Keep a write pointer.', answer: 'def remove_all(arr, val):\n    w = 0\n    for r in range(len(arr)):\n        if arr[r] != val:\n            arr[w] = arr[r]\n            w += 1\n    del arr[w:]\n    return w' },
    { level: 'Medium', kind: 'Debugging', prompt: 'Removing items while iterating: for x in arr: if x == 2: arr.remove(x). Why does [2, 2, 3] keep a 2?', hint: 'The iterator holds an index.', answer: 'After removing the first 2 the list is [2, 3], but the iterator moves to index 1 and skips the second 2. Iterate over a copy or use a write pointer.' },
    { level: 'Hard', kind: 'Interview', prompt: 'Why is the cost of deleting from the front of a Python list O(n), and how would you make queue-style removal O(1)?', hint: 'Think of collections.deque.', answer: 'Everything shifts left. A deque is a linked block structure supporting popleft in O(1).' },
  ],
}

/* ----------------------------------------------------------------- reversal */
export const arrayReversalLesson: LessonDef<ArrView> = {
  id: 'arrays-reversal',
  title: 'Reversal',
  tagline: 'Swap the outermost pair, move both pointers inward, repeat until they meet.',
  inputs: [ARR(1, 12)],
  defaults: { arr: [3, 8, 1, 9, 4, 6] },
  presets: [
    { label: 'Even length', values: { arr: [3, 8, 1, 9, 4, 6] } },
    { label: 'Odd length', values: { arr: [1, 2, 3, 4, 5] } },
    { label: 'Two elements', values: { arr: [10, 20] } },
    { label: 'Single element', values: { arr: [7] } },
    { label: 'Palindrome', values: { arr: [1, 2, 3, 2, 1] } },
  ],
  build: (v) => ({ ...buildReversal(arrayFrom(v, 'arr')), frame: frameFor(arrayFrom(v, 'arr').length) }),
  Scene: MemoryRailScene,
  elevation: ELEV,
  concept: {
    sections: memoryConcept([
      { title: 'Intuition', body: ['The first element must end up last and the last first. Swap that pair, then the second and second-last, and so on. Two pointers walk toward each other, so the work stops in the middle.'] },
      { title: 'Why the middle needs no swap', body: ['With an odd length the middle element is already in the right place: left and right meet on it and left < right is false. With an even length the pointers cross, which also ends the loop. Either way floor(n / 2) swaps are made.'] },
      { title: 'In place', body: ['The only extra storage is the two integers left and right, so the extra space is O(1). Python swaps with tuple assignment; the right-hand side is evaluated before either cell is overwritten.'] },
    ]),
    approaches: [
      { name: 'Brute force: copy into a new list', code: ['def reverse_copy(arr):', '    out = []', '    for i in range(len(arr) - 1, -1, -1):', '        out.append(arr[i])', '    return out'], complexity: 'O(n) time, O(n) extra space', note: 'Easy to get right, but doubles the memory.' },
      { name: 'Optimized: two pointers in place', code: ['def reverse(arr):', '    left = 0', '    right = len(arr) - 1', '    while left < right:', '        arr[left], arr[right] = arr[right], arr[left]', '        left += 1', '        right -= 1', '    return arr'], complexity: 'O(n) time, O(1) extra space', note: 'What the lab shows.' },
    ],
  },
  complexity: { rows: [['Time', 'O(n)', 'floor(n / 2) swaps, each O(1).'], ['Space', 'O(1)', 'Two pointers.'], ['Swaps', 'floor(n / 2)', 'Exactly, for any input values.']], notes: ['Rotation can be built from three reversals.'] },
  practice: [
    { level: 'Easy', kind: 'Conceptual', prompt: 'How many swaps reverse an array of length 7? Of length 8?', hint: 'floor(n / 2).', answer: '3 swaps for 7 (the middle stays) and 4 swaps for 8.' },
    { level: 'Easy', kind: 'Dry run', prompt: 'arr = [1, 2, 3, 4, 5]. Show left, right and the array at each loop check.', hint: 'The loop condition is left < right.', answer: 'left=0,right=4: swap [5,2,3,4,1]. left=1,right=3: swap [5,4,3,2,1]. left=2,right=2: stop. Return [5,4,3,2,1].' },
    { level: 'Medium', kind: 'Debugging', prompt: 'What goes wrong with while left <= right?', hint: 'What does swapping an element with itself do?', answer: 'Nothing harmful: when left == right the swap is a no-op, so the result is still correct, just one wasted step. With left > right it would stop. The < version is the standard.' },
    { level: 'Medium', kind: 'Coding', prompt: 'Reverse only the part of the array from index i to j inclusive.', hint: 'Same loop, different starting pointers.', answer: 'def reverse_range(a, i, j):\n    while i < j:\n        a[i], a[j] = a[j], a[i]\n        i += 1\n        j -= 1' },
    { level: 'Medium', kind: 'Pattern', prompt: 'Rotate an array right by k using only reversals.', hint: 'Reverse everything, then each of the two parts.', answer: 'k %= n. Reverse the whole array, reverse the first k elements, reverse the remaining n - k. Three O(n) passes, O(1) space.' },
    { level: 'Easy', kind: 'Interview', prompt: 'How do you check whether an array is a palindrome using the same two pointers?', hint: 'Compare instead of swap.', answer: 'Walk left and right inward; if arr[left] != arr[right] return False. If they meet, return True. O(n) time, O(1) space.' },
  ],
}

export const ARRAY_LESSONS = [arrayTraversalLesson, arraySearchLesson, arrayInsertionLesson, arrayDeletionLesson, arrayReversalLesson]
