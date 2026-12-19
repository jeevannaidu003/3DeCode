import { lessonId } from '../../curriculum/registry'
import type { Loc, PyLesson } from '../pyLesson'
import { ap, arr, concept, cx, ints, num, q, span } from './kit'

const id = (t: string) => lessonId('complexity', t)
const NUMS = [4, 9, 2, 7, 5, 11, 3]
const LEG = [{ color: '#6f7a8c', label: 'Untouched' }, { color: '#ffb020', label: 'Cells the code is reading' }, { color: '#2F8DF0', label: 'Already counted' }]
const PRES = [
  { label: 'Seven values', values: { arr: NUMS } },
  { label: 'Two values', values: { arr: [5, 1] } },
  { label: 'Single value', values: { arr: [8] } },
  { label: 'Ten values', values: { arr: [3, 1, 4, 1, 5, 9, 2, 6, 5, 3] } },
]

export const complexityPy: PyLesson[] = [
  {
    id: id('O(1) Constant Time'),
    title: 'O(1) Constant Time',
    tagline: 'The work does not grow with the input: indexing, len and swaps.',
    inputs: [arr({ min: 2, max: 10, lo: -50, hi: 99 })],
    defaults: { arr: NUMS },
    presets: PRES,
    source: [
      'def constant_work(nums):',
      '    ops = 0',
      '    first = nums[0]',
      '    ops += 1',
      '    last = nums[len(nums) - 1]',
      '    ops += 1',
      '    nums[0], nums[-1] = nums[-1], nums[0]',
      '    ops += 1',
      '    return ops',
    ],
    driver: 'OUT = constant_work(ARR)',
    ref: 'OUT = 3',
    rows: [{ name: 'nums' }],
    pointers: [],
    legend: LEG,
    explain: {
      2: 'ops counts the basic steps we take.',
      3: 'Reading nums[0] jumps straight to the cell: one step, however long the list is.',
      4: 'One step counted.',
      5: 'len() is stored with the list, and nums[n - 1] is again a direct jump.',
      6: 'Two steps so far.',
      7: 'Swapping the two ends touches exactly two cells.',
      8: 'Three steps in total.',
      9: 'ops is 3 whether the list has 2 values or 2 million: that is O(1).',
    },
    concept: concept(
      ['O(1), or constant time, means the number of steps does not depend on the input size n. Reading or writing a list cell by index, taking len(), appending to the end (amortized) and swapping two known positions are all O(1).', 'Constant does not mean fast: it means the cost does not grow. A fixed million steps is still O(1).'],
      ['Opening a book to a known page number. The book can be thin or thick and it takes the same effort.'],
      ['Assuming every one-line statement is O(1): nums.index(x) and x in nums hide an O(n) scan.', 'Forgetting that list.insert(0, x) is O(n).'],
    ),
    complexity: cx([['Index read or write', 'O(1)', 'Direct address.'], ['len(list)', 'O(1)', 'Stored.'], ['Swap two cells', 'O(1)', ''], ['Space', 'O(1)', 'A few variables.']]),
    practice: [
      q('Easy', 'Conceptual', 'Is looking up d[key] in a dict O(1)?', 'Hash table.', 'Yes on average; worst case O(n) with many collisions.'),
      q('Easy', 'Dry run', 'How many steps does nums[0] take for n = 10 and n = 10 million?', 'Direct jump.', 'One in both cases.'),
      q('Medium', 'Debugging', 'Why is "x in nums" not O(1)?', 'What must it check?', 'It may compare against every element, so it is O(n). Use a set for O(1) average.'),
      q('Medium', 'Conceptual', 'Is appending to a Python list O(1)?', 'Amortized.', 'Amortized O(1): usually one step, occasionally a resize that copies everything.'),
    ],
  },

  {
    id: id('O(n) Linear Time'),
    title: 'O(n) Linear Time',
    tagline: 'One pass over the input: the work grows in step with n.',
    inputs: [arr({ min: 1, max: 10, lo: -50, hi: 99 })],
    defaults: { arr: NUMS },
    presets: PRES,
    source: [
      'def find_max(nums):',
      '    ops = 0',
      '    best = nums[0]',
      '    for i in range(1, len(nums)):',
      '        ops += 1',
      '        if nums[i] > best:',
      '            best = nums[i]',
      '    return [best, ops]',
    ],
    driver: 'OUT = find_max(ARR)',
    ref: 'OUT = [max(ARR), len(ARR) - 1]',
    rows: [{ name: 'nums' }],
    pointers: [{ name: 'i' }],
    marks: (loc: Loc) => {
      const [i] = ints(loc, 'i')
      return i === null ? [] : span(0, 1, i - 1, 'info')
    },
    legend: LEG,
    explain: {
      2: 'ops counts comparisons.',
      3: 'Assume the first value is the largest seen so far.',
      4: 'The loop visits every remaining index once: n - 1 visits.',
      5: 'One comparison counted. ops grows by one per element.',
      6: 'Is nums[{i}] bigger than best = {best}?',
      7: 'Yes: update best.',
      8: 'Return the maximum and the number of comparisons: always len(nums) - 1.',
    },
    concept: concept(
      ['O(n), linear time, means the number of steps grows in direct proportion to the input size. Double the list and the loop does about twice the work.', 'Finding a maximum, summing, counting, and a single scan with a membership test are the classic O(n) tasks. Any algorithm that must look at every element at least once is Omega(n).'],
      ['Reading every name on a class list to find the longest one.'],
      ['Counting nested statements instead of nested loops.', 'Dropping constants: 2n and n + 5 are both O(n).'],
      [
        ap('Sort then take the last', ['sorted(nums)[-1]'], 'O(n log n)', 'Does extra work.'),
        ap('Single pass', ['best = nums[0]', 'for x in nums: best = max(best, x)'], 'O(n)', 'The minimum possible.'),
      ],
    ),
    complexity: cx([['Comparisons', 'n - 1', ''], ['Time', 'O(n)', ''], ['Space', 'O(1)', 'Only best and ops.']]),
    practice: [
      q('Easy', 'Dry run', 'How many comparisons for 100 values?', 'n - 1.', '99.'),
      q('Easy', 'Conceptual', 'Is O(2n) different from O(n)?', 'Constants.', 'No: Big O ignores constant factors.'),
      q('Medium', 'Coding', 'Find both min and max in one pass.', 'Track two values.', 'Keep lo and hi and update each per element: still O(n).'),
      q('Medium', 'Conceptual', 'Two separate loops over n items: complexity?', 'Add, not multiply.', 'O(n) + O(n) = O(n).'),
    ],
  },

  {
    id: id('O(n²) Quadratic Time'),
    title: 'O(n²) Quadratic Time',
    tagline: 'A loop inside a loop: every element is compared with every other.',
    inputs: [arr({ min: 1, max: 8, lo: -50, hi: 99 })],
    defaults: { arr: [4, 9, 2, 7, 5, 11] },
    presets: [
      { label: 'Six values', values: { arr: [4, 9, 2, 7, 5, 11] } },
      { label: 'Single value', values: { arr: [8] } },
      { label: 'Duplicates', values: { arr: [3, 3, 3, 3] } },
    ],
    source: [
      'def count_pairs(nums):',
      '    ops = 0',
      '    pairs = 0',
      '    for i in range(len(nums)):',
      '        for j in range(i + 1, len(nums)):',
      '            ops += 1',
      '            if nums[i] < nums[j]:',
      '                pairs += 1',
      '    return [pairs, ops]',
    ],
    driver: 'OUT = count_pairs(ARR)',
    ref: 'OUT = [sum(1 for i in range(len(ARR)) for j in range(i + 1, len(ARR)) if ARR[i] < ARR[j]), len(ARR) * (len(ARR) - 1) // 2]',
    rows: [{ name: 'nums' }],
    pointers: [{ name: 'i' }, { name: 'j' }],
    legend: [{ color: '#6f7a8c', label: 'Untouched' }, { color: '#ffb020', label: 'Pair (i, j) being compared' }],
    explain: {
      2: 'ops counts comparisons.',
      3: 'pairs counts increasing pairs.',
      4: 'The outer loop picks a left element i.',
      5: 'The inner loop picks every element to the right of i. It restarts for each i.',
      6: 'One more comparison counted.',
      7: 'Is nums[{i}] smaller than nums[{j}]?',
      8: 'Yes: this is an increasing pair.',
      9: 'ops ends at n(n - 1) / 2: it grows with the square of n.',
    },
    concept: concept(
      ['O(n^2), quadratic time, appears when a loop over n items contains another loop over up to n items. The inner body runs about n * n / 2 times here: n(n - 1) / 2 comparisons.', 'Double n and the work quadruples. Comparing all pairs, bubble/selection/insertion sort and naive duplicate checks are the typical examples.'],
      ['A handshake party: every guest shakes hands with every other. 10 guests mean 45 handshakes; 20 guests mean 190.'],
      ['Thinking n(n - 1) / 2 is not O(n^2): the constant 1/2 and the lower term are dropped.'],
      [
        ap('Nested loops', ['for i ...:', '    for j in range(i + 1, n): ...'], 'O(n^2) time, O(1) space', 'Fine for small n.'),
        ap('Hash set for duplicates', ['seen = set()', 'for x in nums:', '    if x in seen: return True', '    seen.add(x)'], 'O(n) time, O(n) space', 'Trades memory for time.'),
      ],
    ),
    complexity: cx([['Comparisons', 'n(n - 1) / 2', '6 values: 15. 12 values: 66.'], ['Time', 'O(n^2)', ''], ['Space', 'O(1)', '']]),
    practice: [
      q('Easy', 'Dry run', 'Comparisons for n = 5?', 'n(n - 1) / 2.', '10.'),
      q('Easy', 'Conceptual', 'If n doubles, what happens to the work?', 'Square.', 'It becomes four times larger.'),
      q('Medium', 'Debugging', 'Three nested loops over n: complexity?', 'Multiply.', 'O(n^3).'),
      q('Medium', 'Interview', 'How would you speed up a pair search?', 'Hash or sort.', 'Use a hash set (O(n)) or sort and use two pointers (O(n log n)).'),
    ],
  },

  {
    id: id('O(log n) Logarithmic Time'),
    title: 'O(log n) Logarithmic Time',
    tagline: 'Halve the problem each step: a million items need about 20 steps.',
    inputs: [arr({ min: 1, max: 12, sorted: true, lo: 0, hi: 99, label: 'Sorted array' }), num('target', 'Target', 0, 99)],
    defaults: { arr: [2, 5, 8, 12, 16, 23, 38, 56, 72, 91], target: 23 },
    presets: [
      { label: 'Found in the middle', values: { arr: [2, 5, 8, 12, 16, 23, 38, 56, 72, 91], target: 23 } },
      { label: 'Not present', values: { arr: [2, 5, 8, 12, 16, 23, 38, 56, 72, 91], target: 40 } },
      { label: 'Single value', values: { arr: [7], target: 7 } },
    ],
    source: [
      'def halving_steps(nums, target):',
      '    lo, hi = 0, len(nums) - 1',
      '    steps = 0',
      '    while lo <= hi:',
      '        steps += 1',
      '        mid = (lo + hi) // 2',
      '        if nums[mid] == target:',
      '            return steps',
      '        if nums[mid] < target:',
      '            lo = mid + 1',
      '        else:',
      '            hi = mid - 1',
      '    return steps',
    ],
    driver: 'OUT = halving_steps(ARR, TARGET)',
    ref: `
lo, hi, steps = 0, len(ARR) - 1, 0
while lo <= hi:
    steps += 1
    mid = (lo + hi) // 2
    if ARR[mid] == TARGET:
        break
    if ARR[mid] < TARGET:
        lo = mid + 1
    else:
        hi = mid - 1
OUT = steps`,
    rows: [{ name: 'nums' }],
    pointers: [{ name: 'lo' }, { name: 'mid' }, { name: 'hi' }],
    window: { from: 'lo', to: 'hi' },
    legend: [{ color: '#6f7a8c', label: 'Discarded' }, { color: '#2F8DF0', label: 'Still possible (lo..hi)' }, { color: '#ffb020', label: 'lo / mid / hi' }],
    explain: {
      2: 'The candidate range starts as the whole array.',
      3: 'steps counts how many halvings we do.',
      4: 'While some candidates remain.',
      5: 'One more step. The range will be about half as big after this pass.',
      6: 'Look at the middle cell of the current range.',
      7: 'Is the middle the target?',
      8: 'Found it. steps is the answer.',
      9: 'Is the middle too small? Then everything at or left of it can be thrown away.',
      10: 'Discard the left half.',
      11: 'Otherwise the middle is too large.',
      12: 'Discard the right half.',
      13: 'The range is empty: the target is absent. steps is still about log2(n).',
    },
    concept: concept(
      ['O(log n) means the work grows with the number of times you can halve n before reaching 1. Binary search discards half of the remaining candidates every step, so 1,000 items need about 10 steps and a million need about 20.', 'Logarithmic growth is almost flat: that is why logarithmic algorithms scale so well.'],
      ['Guess a number from 1 to 1000 with "higher or lower" hints: ten guesses are always enough.'],
      ['Applying binary search to unsorted data.', 'Forgetting that the base of the logarithm does not matter in Big O.'],
    ),
    complexity: cx([['Steps', 'about log2(n) + 1', 'n = 10: at most 4. n = 1,000,000: at most 20.'], ['Time', 'O(log n)', ''], ['Space', 'O(1)', 'Iterative.']]),
    practice: [
      q('Easy', 'Dry run', 'Max steps for n = 16?', 'log2(16) + 1.', '5.'),
      q('Easy', 'Conceptual', 'Why is the log base ignored?', 'Constant factor.', 'log2 n and log10 n differ by a constant factor.'),
      q('Medium', 'Conceptual', 'What other code is O(log n)?', 'Loops that halve.', 'while n > 1: n //= 2, and balanced tree lookups.'),
      q('Medium', 'Debugging', 'Why must nums be sorted?', 'Discarding a half.', 'Otherwise comparing with mid says nothing about which half holds the target.'),
    ],
  },

  {
    id: id('Best, Average and Worst Case'),
    title: 'Best, Average and Worst Case',
    tagline: 'The same linear search can cost 1 step or n steps, depending on the input.',
    inputs: [arr({ min: 1, max: 10, lo: 0, hi: 99 }), num('target', 'Target', 0, 99)],
    defaults: { arr: [8, 3, 9, 5, 1, 7], target: 5 },
    presets: [
      { label: 'Best: first cell', values: { arr: [8, 3, 9, 5, 1, 7], target: 8 } },
      { label: 'Middle', values: { arr: [8, 3, 9, 5, 1, 7], target: 5 } },
      { label: 'Worst: absent', values: { arr: [8, 3, 9, 5, 1, 7], target: 6 } },
      { label: 'Worst: last cell', values: { arr: [8, 3, 9, 5, 1, 7], target: 7 } },
    ],
    source: [
      'def linear_search(nums, target):',
      '    checks = 0',
      '    for i in range(len(nums)):',
      '        checks += 1',
      '        if nums[i] == target:',
      '            return [i, checks]',
      '    return [-1, checks]',
    ],
    driver: 'OUT = linear_search(ARR, TARGET)',
    ref: `
idx = ARR.index(TARGET) if TARGET in ARR else -1
OUT = [idx, idx + 1 if idx >= 0 else len(ARR)]`,
    rows: [{ name: 'nums' }],
    pointers: [{ name: 'i' }],
    marks: (loc: Loc) => {
      const [i] = ints(loc, 'i')
      return i === null ? [] : span(0, 0, i - 1, 'info')
    },
    legend: LEG,
    explain: {
      2: 'checks counts how many cells we examine.',
      3: 'Visit cells from left to right.',
      4: 'One more cell examined.',
      5: 'Is nums[{i}] the target?',
      6: 'Found: return the index and the work done.',
      7: 'Not found after examining every cell: n checks.',
    },
    concept: concept(
      ['Complexity depends on the input, not only its size. Best case is the cheapest input (target in the first cell: 1 check). Worst case is the costliest (target last or absent: n checks). Average case assumes a distribution: if the target is equally likely anywhere, about (n + 1) / 2 checks.', 'Unless stated otherwise, Big O quotes the worst case, because it is a guarantee. Algorithms like quick sort have very different best, average and worst cases.'],
      ['Looking for your keys: sometimes they are in the first pocket, sometimes in the last, and sometimes missing.'],
      ['Mixing up the case with the notation: Big O is an upper bound; it can describe the best case too.', 'Quoting the best case as if it were typical.'],
    ),
    complexity: cx([['Best case', 'O(1)', 'Target at index 0.'], ['Average case', 'O(n)', 'About n / 2 checks.'], ['Worst case', 'O(n)', 'Absent or last: n checks.'], ['Space', 'O(1)', '']]),
    practice: [
      q('Easy', 'Dry run', 'Checks to find 8 in [8, 3, 9]?', 'First cell.', '1.'),
      q('Easy', 'Conceptual', 'Which case does O(n) usually describe?', 'Guarantee.', 'The worst case.'),
      q('Medium', 'Conceptual', 'Best case of insertion sort?', 'Already sorted.', 'O(n).'),
      q('Hard', 'Interview', 'Why can the average case be hard to state?', 'Needs a distribution.', 'It depends on an assumed distribution of inputs, which real data may not follow.'),
    ],
  },
]
