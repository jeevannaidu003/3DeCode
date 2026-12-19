import type { Concept, Question } from './types'

export const BUBBLE_ID = 'sorting-bubble-sort'
export const BUBBLE_TAGLINE = 'Compare neighbours and swap them, so the largest value bubbles to the end of each pass.'

export const bubbleConcept: Concept = {
  sections: [
    { title: 'Concept', body: ['Bubble sort repeatedly walks through the array comparing each pair of neighbours. If a pair is in the wrong order it swaps them. After one full pass the largest remaining value has moved to its final position at the right end, like a bubble rising to the surface.'] },
    { title: 'Intuition', body: ['A sorted array has no adjacent pair out of order. Bubble sort removes out-of-order neighbours until none are left. Each pass fixes one more element at the end, so the unsorted part shrinks by one: the inner loop runs n-1-i times.'] },
    { title: 'The swapped flag', body: ['If a whole pass makes no swap, every neighbour pair is in order, so the array is sorted and the algorithm can stop. This early exit makes the best case (already sorted input) O(n) instead of O(n²).'] },
    { title: 'Stability', body: ['Equal elements are never swapped, because the code swaps only when arr[j] > arr[j + 1] (strictly). Equal values therefore keep their original relative order, so bubble sort is stable.'] },
  ],
  approaches: [
    { name: 'Brute force: no early exit', code: ['def bubble_sort(arr):', '    n = len(arr)', '    for i in range(n - 1):', '        for j in range(n - 1 - i):', '            if arr[j] > arr[j + 1]:', '                arr[j], arr[j + 1] = arr[j + 1], arr[j]', '    return arr'], complexity: 'O(n²) time in every case, O(1) space', note: 'Always makes n(n-1)/2 comparisons, even on sorted input.' },
    { name: 'Optimized: stop when a pass makes no swap', code: ['def bubble_sort(arr):', '    n = len(arr)', '    for i in range(n - 1):', '        swapped = False', '        for j in range(n - 1 - i):', '            if arr[j] > arr[j + 1]:', '                arr[j], arr[j + 1] = arr[j + 1], arr[j]', '                swapped = True', '        if not swapped:', '            break', '    return arr'], complexity: 'O(n) best, O(n²) average and worst, O(1) space', note: 'This is the version animated in the lab.' },
  ],
}

const q = (level: Question['level'], kind: Question['kind'], prompt: string, hint: string, answer: string): Question => ({ level, kind, prompt, hint, answer })

export const bubblePractice: Question[] = [
  q('Easy', 'Dry run', 'Sort [5, 1, 4, 2] ascending. Write the array after each pass.', 'After pass 1 the largest value is at the end.', 'Pass 1: [1, 4, 2, 5]. Pass 2: [1, 2, 4, 5]. Pass 3: no swaps, stop. Result [1, 2, 4, 5].'),
  q('Easy', 'Conceptual', 'After pass k, which elements are guaranteed to be in their final position?', 'Where does the largest remaining value end up each pass?', 'The last k elements, which are the k largest values in sorted order.'),
  q('Medium', 'Debugging', 'A version loops for j in range(n - 1) in every pass instead of range(n - 1 - i). Is it still correct? Is it slower?', 'Does comparing the already-sorted tail change anything?', 'Still correct: the sorted tail is in order, so those extra comparisons never swap. It is slower: it wastes i comparisons on each pass.'),
  q('Medium', 'Coding', 'Modify the code to sort in descending order.', 'Which comparison decides when a pair is out of order?', 'Change arr[j] > arr[j + 1] to arr[j] < arr[j + 1]. A pair is out of order when the left value is smaller.'),
  q('Hard', 'Pattern', 'What is the maximum number of swaps bubble sort performs on n elements, and which input causes it?', 'Each swap removes exactly one inversion (a pair out of order).', 'n(n-1)/2, on a strictly decreasing array: every pair is an inversion and each swap fixes exactly one.'),
  q('Medium', 'Interview', 'When would you actually use bubble sort, and what would you use instead?', 'Think about input size and nearly sorted data.', 'Rarely in production. It is useful for teaching and for tiny or nearly sorted inputs. Insertion sort is usually better in those cases, and Python code should use sorted() (Timsort, O(n log n)).'),
]
