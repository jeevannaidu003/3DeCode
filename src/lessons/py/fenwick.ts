import type { PyLesson } from '../pyLesson'
import { arr, mk, num } from './kit'

const BIT = '_n = len(ARR)\n_B = [0] * (_n + 1)\nfor _i in range(1, _n + 1):\n    _j = _i\n    while _j <= _n:\n        _B[_j] += ARR[_i - 1]\n        _j += _j & -_j\n'
const bars = { scene: 'bars' as const, legend: [{ color: '#6f7a8c', label: 'Fenwick cell (partial sum)' }, { color: '#ffb020', label: 'Cell being used' }] }
const FA = arr({ min: 1, max: 8, lo: 0, hi: 30, label: 'Array values (1-indexed in the tree)' })
const FP = [
  { label: 'Eight values', values: { arr: [3, 2, 5, 1, 4, 6, 2, 3] } },
  { label: 'Four values', values: { arr: [4, 1, 3, 2] } },
  { label: 'Single value', values: { arr: [9] } },
]

export const fenwickPy: PyLesson[] = [
  mk({
    cat: 'fenwick', title: 'The Lowbit Trick', scene: 'bits',
    tagline: 'x & -x isolates the lowest set bit. Adding it hops upward through the Fenwick tree.',
    inputs: [num('x', 'Start index x', 1, 15), num('n', 'Tree size n', 1, 16)],
    defaults: { x: 5, n: 16 },
    presets: [{ label: 'x = 5', values: { x: 5, n: 16 } }, { label: 'x = 3', values: { x: 3, n: 16 } }, { label: 'x = 8 (power of two)', values: { x: 8, n: 16 } }, { label: 'Small tree', values: { x: 1, n: 6 } }],
    source: [
      'def update_path(x, n):',
      '    path = []',
      '    while x <= n:',
      '        path.append(x)',
      '        low = x & -x',
      '        x += low',
      '    return path',
    ],
    driver: 'OUT = update_path(X, N)',
    ref: '_p = []\n_x = X\nwhile _x <= N:\n    _p.append(_x)\n    _x += _x & (~_x + 1)\nOUT = _p',
    rows: [{ name: 'x', int: true }, { name: 'low', int: true }],
    legend: [{ color: '#1d2430', label: 'Bit is 0' }, { color: '#2F8DF0', label: 'Bit is 1' }],
    explain: {
      2: 'path will list every Fenwick cell a point update touches.',
      3: 'Continue while x is still inside the tree.',
      4: 'Cell x covers part of the array and must be updated.',
      5: 'x & -x keeps only the lowest 1 bit of x (the second row). In two\'s complement, -x flips every bit above that bit.',
      6: 'Adding the lowest bit moves to the next cell whose range covers x: a carry ripples the low bit upward.',
      7: 'The path has at most log2(n) + 1 cells.',
    },
    what: ['In a Fenwick tree (binary indexed tree), cell i stores the sum of a block whose length is the lowest set bit of i: lowbit(i) = i & -i. Cell 6 (binary 110) has lowbit 2 and covers positions 5 and 6; cell 8 (1000) has lowbit 8 and covers 1 to 8.', 'A point update must change every cell whose block contains the position: start at i and repeatedly add lowbit(i). A prefix query walks the opposite way, subtracting lowbit(i). Both take O(log n) hops because each hop changes the bit pattern.'],
    idea: 'The binary representation is the map: the lowest 1 bit says how big a jump to make.',
    mistakes: ['Starting at index 0: lowbit(0) is 0 and the loop never ends. Fenwick trees are 1-indexed.', 'Confusing x & -x with x & (x - 1) (which clears the lowest set bit).'],
    cx: [['Hops per update', 'O(log n)', 'At most the number of bits.'], ['Space', 'O(1)', '']],
    qs: [['Easy', 'Dry run', 'lowbit(12)?', '12 = 1100.', '4.'], ['Easy', 'Conceptual', 'Why can x & -x give the lowest set bit?', 'Two\'s complement.', '-x is ~x + 1: the +1 carries through the trailing zeros, restoring bits up to and including the lowest 1.'], ['Medium', 'Dry run', 'Update path from 5 in a tree of size 16?', '5, 6, 8, 16.', '[5, 6, 8, 16].'], ['Medium', 'Conceptual', 'What does x & (x - 1) do?', 'Clear the lowest 1.', 'It clears the lowest set bit.']],
  }),

  mk({
    ...bars, cat: 'fenwick', title: 'Point Update',
    tagline: 'Add a value at one position by walking up with i += i & -i.',
    inputs: [FA, num('idx', 'Position (1-based)', 1, 8), num('delta', 'Amount to add', -10, 20)],
    defaults: { arr: [3, 2, 5, 1, 4, 6, 2, 3], idx: 3, delta: 7 },
    presets: [
      { label: 'Add 7 at position 3', values: { arr: [3, 2, 5, 1, 4, 6, 2, 3], idx: 3, delta: 7 } },
      { label: 'Position 1', values: { arr: [3, 2, 5, 1, 4, 6, 2, 3], idx: 1, delta: 5 } },
      { label: 'Last position', values: { arr: [3, 2, 5, 1, 4, 6, 2, 3], idx: 8, delta: 2 } },
      { label: 'Four values', values: { arr: [4, 1, 3, 2], idx: 2, delta: 3 } },
    ],
    source: [
      'def update(tree, i, delta):',
      '    n = len(tree) - 1',
      '    while i <= n:',
      '        tree[i] += delta',
      '        i += i & -i',
      '    return tree',
    ],
    driver: `${BIT}_k = min(IDX, _n)\nOUT = update(_B, _k, DELTA)`,
    ref: `_n = len(ARR)\n_k = min(IDX, _n)\n_a = ARR[:]\n_a[_k - 1] += DELTA\n_B = [0] * (_n + 1)\nfor _i in range(1, _n + 1):\n    _j = _i\n    while _j <= _n:\n        _B[_j] += _a[_i - 1]\n        _j += _j & -_j\nOUT = _B`,
    rows: [{ name: 'tree', label: 'tree (index 0 unused)' }],
    ptrs: [{ name: 'i' }],
    explain: {
      2: 'n is the number of positions. Cell 0 is unused.',
      3: 'Stay inside the tree.',
      4: 'This cell\'s block contains the changed position: add delta.',
      5: 'Jump to the next cell whose block also contains it: add the lowest set bit.',
      6: 'Only O(log n) cells changed.',
    },
    what: ['A Fenwick tree stores partial sums in an array so both point updates and prefix queries are O(log n) with almost no memory overhead. To add delta at position i, update cell i and then every cell reached by i += i & -i until you pass n.', 'Compared with a segment tree it is shorter code and smaller constants, but it is specialised to prefix-style (invertible) operations such as sums.'],
    idea: 'Announce a change to the smallest group first, then to successively bigger groups that contain it.',
    mistakes: ['Using index 0.', 'Forgetting that the cell holds a partial sum, not the element itself.'],
    cx: [['Update', 'O(log n)', ''], ['Space', 'O(n)', 'One extra cell.']],
    qs: [['Easy', 'Dry run', 'Update path from i = 1 for n = 8?', '1, 2, 4, 8.', 'Cells 1, 2, 4 and 8.'], ['Easy', 'Conceptual', 'Why 1-indexed?', 'lowbit(0) = 0.', 'With i = 0 the jump is 0 and the loop never advances.'], ['Medium', 'Conceptual', 'Fenwick vs segment tree?', 'Scope.', 'Fenwick is simpler and faster for sums/prefix queries; segment trees handle min/max and lazy range updates.'], ['Medium', 'Coding', 'Set a value instead of add?', 'Difference.', 'Compute delta = new - old using a copy of the original array.']],
  }),

  mk({
    ...bars, cat: 'fenwick', title: 'Prefix Query',
    tagline: 'The sum of the first i values: add a cell, then strip its lowest bit, and repeat.',
    inputs: [FA, num('idx', 'Prefix length (1-based)', 1, 8)],
    defaults: { arr: [3, 2, 5, 1, 4, 6, 2, 3], idx: 7 },
    presets: [
      { label: 'Prefix of 7', values: { arr: [3, 2, 5, 1, 4, 6, 2, 3], idx: 7 } },
      { label: 'Whole array', values: { arr: [3, 2, 5, 1, 4, 6, 2, 3], idx: 8 } },
      { label: 'First value', values: { arr: [3, 2, 5, 1, 4, 6, 2, 3], idx: 1 } },
      { label: 'Four values', values: { arr: [4, 1, 3, 2], idx: 3 } },
    ],
    source: [
      'def prefix_sum(tree, i):',
      '    total = 0',
      '    while i > 0:',
      '        total += tree[i]',
      '        i -= i & -i',
      '    return total',
    ],
    driver: `${BIT}OUT = prefix_sum(_B, min(IDX, _n))`,
    ref: 'OUT = sum(ARR[:min(IDX, len(ARR))])',
    rows: [{ name: 'tree', label: 'tree (index 0 unused)' }],
    ptrs: [{ name: 'i' }],
    explain: {
      2: 'total collects the prefix sum.',
      3: 'Continue until no positions remain.',
      4: 'Cell i holds the sum of a block of lowbit(i) values ending at i. Add it.',
      5: 'Remove the lowest set bit: jump to the cell covering the positions just before this block.',
      6: 'The blocks visited tile the prefix exactly: at most log2(n) of them.',
    },
    what: ['A prefix query sums the first i values by adding a few block sums. Cell i covers a block of lowbit(i) positions ending at i, so after adding it the remaining positions are 1..i - lowbit(i). Stripping the lowest set bit repeats this until nothing remains.', 'The number of blocks equals the number of 1 bits in i, at most about log2(n). A range sum (l, r) is prefix(r) - prefix(l - 1).'],
    idea: 'Write i in binary: each 1 bit is one block of the prefix, largest block first.',
    mistakes: ['Using i += lowbit in a query (that is the update direction).', 'Forgetting prefix(l - 1) when computing a range.'],
    cx: [['Query', 'O(log n)', 'Number of set bits.'], ['Space', 'O(1)', '']],
    qs: [['Easy', 'Dry run', 'Cells used for i = 7?', '7, 6, 4.', 'Cells 7, 6 and 4.'], ['Easy', 'Conceptual', 'How many cells for i = 8?', 'One bit.', 'One: cell 8.'], ['Medium', 'Coding', 'Range sum from l to r?', 'Subtract.', 'prefix(r) - prefix(l - 1).'], ['Hard', 'Interview', 'Count inversions with a Fenwick tree?', 'Rank counts.', 'Scan from the right, query how many smaller values were seen, then add the current value\'s rank: O(n log n).']],
  }),
]
void bars
