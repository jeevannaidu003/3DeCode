import type { LessonDef } from './types'
import { buildBinarySearch, type BSView } from '../engines/algorithms/searching/binarySearch'
import { BinarySearchScene } from '../components/visualization/scenes/BinarySearchScene'
import { boardLayout } from '../engines/visualization/layout'
import { arrayFrom, numberFrom } from './util'

export const binarySearchLesson: LessonDef<BSView> = {
  id: 'binary-search-classic-binary-search',
  title: 'Classic Binary Search',
  tagline: 'Halve the search window every step by comparing against the middle.',
  inputs: [
    { id: 'arr', kind: 'array', label: 'Array (sorted automatically)', min: 2, max: 16, sorted: true },
    { id: 'target', kind: 'number', label: 'Target', min: -999, max: 999 },
  ],
  defaults: { arr: [3, 8, 12, 19, 25, 31, 44, 57, 63, 78], target: 44 },
  presets: [
    { label: 'Found in the middle', values: { arr: [3, 8, 12, 19, 25, 31, 44, 57, 63, 78], target: 25 } },
    { label: 'Found near the end', values: { arr: [3, 8, 12, 19, 25, 31, 44, 57, 63, 78], target: 63 } },
    { label: 'First element', values: { arr: [3, 8, 12, 19, 25, 31, 44, 57, 63, 78], target: 3 } },
    { label: 'Not present', values: { arr: [3, 8, 12, 19, 25, 31, 44, 57, 63, 78], target: 40 } },
    { label: 'Smaller than all', values: { arr: [10, 20, 30, 40, 50, 60], target: 5 } },
    { label: 'Duplicates', values: { arr: [4, 4, 4, 4, 4, 9, 9], target: 4 } },
  ],
  build(values) {
    const arr = arrayFrom(values, 'arr').slice().sort((a, b) => a - b)
    const target = numberFrom(values, 'target')
    const b = buildBinarySearch(arr, target)
    const l = boardLayout(arr)
    return { ...b, frame: { width: l.total * 1.25 + 4, height: l.hMax * 3 + 3, center: [0, l.hMax * 0.5, 0] } }
  },
  Scene: BinarySearchScene,
  concept: {
    sections: [
      {
        title: 'Concept',
        body: [
          'Binary search finds a target in a sorted array. It looks at the middle element of a window, compares it with the target, and throws away the half that cannot contain the target.',
          'The window is the range low..high. Each step moves low up or high down, so the window shrinks by about half.',
        ],
      },
      {
        title: 'Intuition',
        body: [
          'Looking up a word in a dictionary, you never read every page. You open near the middle, see whether your word comes before or after, and continue in that half. Sorting is what makes the shortcut valid: one comparison rules out half the remaining entries.',
          'Doubling the array adds only one more step. A million sorted values need at most 20 comparisons.',
        ],
      },
      {
        title: 'Why the loop is correct',
        body: [
          'Invariant: if the target is in the array, it is inside arr[low..high]. The code keeps that true. When arr[mid] < target, everything up to mid is too small, so low = mid + 1. When arr[mid] > target, everything from mid is too big, so high = mid - 1.',
          'The loop ends when low > high. The window is empty, and by the invariant the target cannot be present.',
        ],
      },
      {
        title: 'Common mistakes',
        body: [
          'Writing low < high instead of low <= high skips the case where one element is left.',
          'Writing low = mid or high = mid (without +1 / -1) can loop forever when the window has two elements.',
          'Running it on an unsorted array silently returns wrong answers.',
        ],
      },
    ],
    approaches: [
      {
        name: 'Brute force: linear scan',
        code: ['def linear_search(arr, target):', '    for i in range(len(arr)):', '        if arr[i] == target:', '            return i', '    return -1'],
        complexity: 'O(n) time, O(1) space',
        note: 'Works on any array, but checks elements one by one.',
      },
      {
        name: 'Optimized: binary search',
        code: ['def binary_search(arr, target):', '    low, high = 0, len(arr) - 1', '    while low <= high:', '        mid = (low + high) // 2', '        if arr[mid] == target:', '            return mid', '        if arr[mid] < target:', '            low = mid + 1', '        else:', '            high = mid - 1', '    return -1'],
        complexity: 'O(log n) time, O(1) space',
        note: 'Requires sorted input.',
      },
    ],
  },
  complexity: {
    rows: [
      ['Best case', 'O(1)', 'The first middle element is the target.'],
      ['Average case', 'O(log n)', 'The window halves until it reaches one element.'],
      ['Worst case', 'O(log n)', 'About floor(log2 n) + 1 iterations when the target is absent.'],
      ['Space', 'O(1)', 'Only low, high and mid are stored.'],
    ],
    notes: [
      'n = 1,000 needs at most 10 iterations; n = 1,000,000 needs at most 20.',
      'Sorting first costs O(n log n), so binary search pays off when you search many times.',
    ],
  },
  practice: [
    { level: 'Easy', kind: 'Conceptual', prompt: 'Why does binary search require a sorted array?', hint: 'What lets you discard half the window after one comparison?', answer: 'The comparison arr[mid] < target only tells you the target is on the right if everything left of mid is no larger than arr[mid]. Sorting guarantees that, so one comparison eliminates half the elements.' },
    { level: 'Easy', kind: 'Dry run', prompt: 'arr = [2, 4, 6, 8, 10], target = 8. Write low, high and mid for each iteration.', hint: 'mid = (low + high) // 2. Update low or high after comparing.', answer: 'Iteration 1: low=0, high=4, mid=2, arr[2]=6 < 8 so low=3. Iteration 2: low=3, high=4, mid=3, arr[3]=8, found. Return 3.' },
    { level: 'Medium', kind: 'Debugging', prompt: 'A version uses "low = mid" instead of "low = mid + 1". Find an input where it never terminates.', hint: 'Try a window of two elements.', answer: 'arr = [1, 2], target = 2: low=0, high=1, mid=0, arr[0]=1 < 2, so low = mid = 0 again. The window never changes, so the loop runs forever.' },
    { level: 'Medium', kind: 'Coding', prompt: 'Return the index of the FIRST occurrence of target in a sorted array with duplicates, or -1.', hint: 'When you find the target, remember it but keep searching left.', answer: 'def first(arr, t):\n    low, high, ans = 0, len(arr) - 1, -1\n    while low <= high:\n        mid = (low + high) // 2\n        if arr[mid] == t:\n            ans = mid\n            high = mid - 1\n        elif arr[mid] < t:\n            low = mid + 1\n        else:\n            high = mid - 1\n    return ans' },
    { level: 'Hard', kind: 'Pattern', prompt: 'Find the smallest integer x such that x * x >= n, without a loop over every x.', hint: 'The condition x * x >= n is false for small x and true from some point on. That is a sorted yes/no sequence.', answer: 'Binary search over x in [0, n]. If mid * mid >= n, record mid and search left (high = mid - 1); otherwise low = mid + 1. This is binary search on the answer, O(log n).' },
    { level: 'Medium', kind: 'Interview', prompt: 'Many references write mid = low + (high - low) // 2. Why, and does it matter in Python?', hint: 'Think about fixed-width integers.', answer: 'In languages with 32-bit ints, low + high can overflow. low + (high - low) // 2 cannot. Python integers have unlimited size, so (low + high) // 2 is safe, but the safer form is a good habit.' },
  ],
}
