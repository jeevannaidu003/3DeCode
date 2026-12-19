/**
 * Curriculum registry: every category and every planned lesson title.
 * Status (live / planned) is NOT stored here. It is derived from the
 * implementation map in ./implemented.ts, so the registry cannot claim a
 * lesson exists when it does not.
 */
export interface CategoryDef {
  id: string
  title: string
  blurb: string
  goals: string[]
  /** The 3D simulation this category is built around. */
  viz: string
  lessons: string[]
}

export const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

export const lessonId = (categoryId: string, title: string) => `${categoryId}-${slug(title)}`

export const CATEGORIES: CategoryDef[] = [
  {
    id: 'python',
    title: 'Python Foundations',
    blurb: 'The Python you need before any algorithm: values, control flow, functions, containers and classes.',
    goals: ['Read and trace short Python programs line by line', 'Choose between lists, tuples, dicts and sets', 'Write functions and small classes'],
    viz: 'Variables as labelled memory slots, loops as rotating execution rings, and a live call-frame stack for functions.',
    lessons: ['Variables and Data Types', 'Input and Output', 'Operators', 'Conditions', 'Loops', 'Functions', 'Lists and Tuples', 'Dictionaries and Sets', 'Strings', 'List Comprehensions', 'Classes and Objects', 'Recursion Fundamentals'],
  },
  {
    id: 'complexity',
    title: 'Time and Space Complexity',
    blurb: 'Measure how an algorithm grows with input size, so you can compare solutions before writing them.',
    goals: ['Classify code as O(1), O(log n), O(n), O(n log n) or O(n²)', 'Separate best, average and worst case', 'Account for memory as well as time'],
    viz: 'Growth curves rendered as terrain, with operation counters running against real inputs of increasing size.',
    lessons: ['Big O Notation', 'O(1) Constant Time', 'O(log n) Logarithmic Time', 'O(n) Linear Time', 'O(n log n) Time', 'O(n²) Quadratic Time', 'Space Complexity', 'Best, Average and Worst Case', 'Amortized Analysis'],
  },
  {
    id: 'arrays',
    title: 'Arrays',
    blurb: 'Contiguous memory, index arithmetic, and the core array techniques that most interview problems build on.',
    goals: ['Explain why indexing is O(1) and insertion is O(n)', 'Apply prefix sums, Kadane and three-way partitioning', 'Reason about subarrays and matrices'],
    viz: 'Memory blocks laid out on an address rail, with shifting, rotation and partition boundaries animated physically.',
    lessons: ['Traversal', 'Insertion', 'Deletion', 'Searching', 'Reversal', 'Rotation', 'Prefix Sum', "Kadane's Algorithm", 'Dutch National Flag', 'Subarrays', 'Matrix Operations', 'Merge Intervals', 'Next Permutation'],
  },
  {
    id: 'strings',
    title: 'Strings',
    blurb: 'Strings as immutable character arrays, and the matching, comparison and palindrome techniques built on them.',
    goals: ['Traverse and compare strings efficiently', 'Implement naive, KMP and Rabin-Karp matching', 'Expand around centers for palindromes'],
    viz: 'Character tiles on a tape with a sliding pattern gate; KMP failure links drawn as arcs.',
    lessons: ['Traversal and Indexing', 'Palindrome Check', 'Anagram Check', 'Reverse Words', 'Longest Common Prefix', 'Naive Pattern Matching', 'KMP Algorithm', 'Rabin-Karp', 'Z-Algorithm', 'Longest Palindromic Substring'],
  },
  {
    id: 'hashing',
    title: 'Hashing',
    blurb: 'Turn lookups into O(1) with hash tables, and learn the problem patterns that rely on them.',
    goals: ['Explain hash functions, buckets and collisions', 'Use dicts and sets for counting and lookup', 'Recognize complement and frequency patterns'],
    viz: 'A bucket array where keys drop through a hash function; collision chains grow as linked nodes.',
    lessons: ['Hash Tables', 'Hash Functions', 'Collision Handling', 'Frequency Counting', 'Two Sum', 'Group Anagrams', 'Subarray Sum Equals K', 'Longest Consecutive Sequence', 'Sets and Duplicates'],
  },
  {
    id: 'two-pointers',
    title: 'Two Pointers',
    blurb: 'Replace nested loops with two indices that move toward or past each other.',
    goals: ['Decide when pointers should move inward, in tandem or at different speeds', 'Solve sorted-array pair problems in O(n)', 'Partition arrays in place'],
    viz: 'Two glowing cursors on an array rail with the discarded region fading as they close in.',
    lessons: ['Opposite-end Pointers', 'Two Sum II (Sorted)', 'Remove Duplicates', 'Container With Most Water', 'Three Sum', 'Fast and Slow Pointers', 'Partitioning', 'Merge Sorted Arrays'],
  },
  {
    id: 'sliding-window',
    title: 'Sliding Window',
    blurb: 'Maintain a moving range over an array or string, updating answers incrementally.',
    goals: ['Choose fixed or variable windows', 'Maintain window state in O(1) per move', 'Spot substring and subarray window problems'],
    viz: 'A translucent glass frame that slides and stretches over blocks while its running total updates.',
    lessons: ['Fixed-size Window', 'Variable-size Window', 'Maximum Sum Subarray of Size K', 'Longest Substring Without Repeating', 'Minimum Window Substring', 'Sliding Window Maximum', 'Longest Repeating Character Replacement'],
  },
  {
    id: 'prefix-sum',
    title: 'Prefix Sum',
    blurb: 'Precompute running totals so any range query costs O(1).',
    goals: ['Build and use 1D and 2D prefix sums', 'Apply difference arrays for range updates', 'Combine prefix sums with hashing'],
    viz: 'A second rail of cumulative towers that grows under the array, with range queries shown as height differences.',
    lessons: ['1D Prefix Sum', 'Range Sum Queries', 'Subarray Sum Equals K', 'Difference Array', '2D Prefix Sum', 'Product of Array Except Self', 'Equilibrium Index'],
  },
  {
    id: 'binary-search',
    title: 'Binary Search',
    blurb: 'Halve the search space every step, on arrays and on answers.',
    goals: ['Write bug-free boundaries and mid computation', 'Find first and last occurrences', 'Binary search on a monotonic answer space'],
    viz: 'Low, high and mid markers on a sorted rail while the discarded half sinks away.',
    lessons: ['Classic Binary Search', 'Lower Bound', 'Upper Bound', 'First and Last Position', 'Search in Rotated Array', 'Peak Element', 'Binary Search on Answer', 'Square Root', 'Capacity to Ship Packages'],
  },
  {
    id: 'sorting',
    title: 'Sorting Algorithms',
    blurb: 'Comparison and non-comparison sorts, with their trade-offs in time, space and stability.',
    goals: ['Trace every classic sort by hand', 'Compare their complexity and stability', 'Know when counting or radix beats comparison sorts'],
    viz: 'Numbered blocks that physically compare, swap, merge and partition on a platform.',
    lessons: ['Bubble Sort', 'Selection Sort', 'Insertion Sort', 'Merge Sort', 'Quick Sort', 'Heap Sort', 'Counting Sort', 'Radix Sort', 'Bucket Sort', 'Stability and Comparison Sorts'],
  },
  {
    id: 'linked-lists',
    title: 'Linked Lists',
    blurb: 'Nodes joined by pointers: the structure behind constant-time inserts and the classic pointer problems.',
    goals: ['Rewire next pointers safely', 'Use fast and slow pointers', 'Handle head, tail and empty-list edge cases'],
    viz: 'Connected 3D nodes with named pointer markers; arrows swing as next references change.',
    lessons: ['Singly Linked List', 'Doubly Linked List', 'Circular Linked List', 'Insertion', 'Deletion', 'Reversal', 'Cycle Detection', 'Intersection', 'Merge Two Sorted Lists', 'Find the Middle', 'Remove Nth From End', 'LRU Cache'],
  },
  {
    id: 'stacks',
    title: 'Stacks',
    blurb: 'Last in, first out: the structure behind undo, parsing and monotonic problems.',
    goals: ['Implement push, pop and peek', 'Use stacks to match brackets and evaluate expressions', 'Apply monotonic stacks'],
    viz: 'Physical blocks dropped into and lifted out of a vertical well.',
    lessons: ['Push', 'Pop', 'Peek', 'Stack Implementation', 'Valid Parentheses', 'Monotonic Stack', 'Next Greater Element', 'Expression Evaluation', 'Histogram Problems', 'Min Stack'],
  },
  {
    id: 'queues',
    title: 'Queues',
    blurb: 'First in, first out: scheduling, breadth-first search and sliding window helpers.',
    goals: ['Implement enqueue and dequeue in O(1)', 'Build circular queues and deques', 'Use monotonic queues'],
    viz: 'A conveyor belt where items enter at the rear and leave at the front.',
    lessons: ['Enqueue and Dequeue', 'Circular Queue', 'Deque', 'Queue using Stacks', 'Monotonic Queue', 'Priority Queue Basics', 'Sliding Window Maximum with Deque'],
  },
  {
    id: 'recursion',
    title: 'Recursion',
    blurb: 'Functions that call themselves: base cases, the call stack and recursion trees.',
    goals: ['Identify base case and recursive step', 'Draw the call stack and recursion tree', 'Estimate recursive running time'],
    viz: 'Nested execution frames that stack up on calls and collapse on returns.',
    lessons: ['Call Stack', 'Base Conditions', 'Factorial', 'Fibonacci Recursion Tree', 'Power Function', 'Tower of Hanoi', 'Recursion on Arrays', 'Time Complexity of Recursion'],
  },
  {
    id: 'backtracking',
    title: 'Backtracking',
    blurb: 'Explore choices, undo them, and prune dead ends.',
    goals: ['Model problems as choose, explore, unchoose', 'Generate subsets, permutations and combinations', 'Prune the search tree'],
    viz: 'A growing decision tree with the current path highlighted and abandoned branches fading out.',
    lessons: ['Subsets', 'Permutations', 'Combinations', 'N-Queens', 'Sudoku Solver', 'Rat in a Maze', 'Word Search', 'Palindrome Partitioning', 'Generate Parentheses'],
  },
  {
    id: 'binary-trees',
    title: 'Binary Trees',
    blurb: 'Hierarchical data and the traversals and recursions that go with it.',
    goals: ['Perform all four traversals by hand', 'Compute height, diameter and balance', 'Find lowest common ancestors'],
    viz: 'A tree that grows node by node, with traversal order traced as a glowing path.',
    lessons: ['Binary Tree Basics', 'Tree Representations', 'Inorder Traversal', 'Preorder Traversal', 'Postorder Traversal', 'Level Order Traversal', 'Height and Depth', 'Diameter', 'Balanced Check', 'Lowest Common Ancestor', 'Path Sum', 'Serialize and Deserialize'],
  },
  {
    id: 'bst',
    title: 'Binary Search Trees',
    blurb: 'Ordered trees that make search, insert and delete O(h).',
    goals: ['State and use the BST invariant', 'Insert and delete including the two-child case', 'Validate a BST and find successors'],
    viz: 'A tree where each comparison drops the search path left or right; deletions re-link subtrees.',
    lessons: ['BST Property', 'Search', 'Insertion', 'Deletion', 'Validate BST', 'Inorder Successor', 'Kth Smallest', 'LCA in a BST', 'Floor and Ceil'],
  },
  {
    id: 'avl',
    title: 'AVL Trees',
    blurb: 'Self-balancing BSTs that keep height logarithmic through rotations.',
    goals: ['Compute balance factors', 'Perform the four rotation cases', 'Trace AVL insertion and deletion'],
    viz: 'A tree whose subtrees physically rotate to restore balance.',
    lessons: ['Balance Factor', 'Left and Right Rotations', 'LL and RR Cases', 'LR and RL Cases', 'AVL Insertion', 'AVL Deletion', 'Red-Black Tree Overview'],
  },
  {
    id: 'heaps',
    title: 'Heaps',
    blurb: 'Priority access in O(log n), stored compactly in an array.',
    goals: ['Sift up and sift down', 'Build a heap in O(n)', 'Solve top-K and merge problems'],
    viz: 'A tree and its backing array shown together, with elements bubbling up and sinking down.',
    lessons: ['Min Heap', 'Max Heap', 'Heap Insertion', 'Heap Deletion', 'Heapify', 'Build Heap', 'Heap Sort', 'Priority Queue', 'Top K Elements', 'Merge K Sorted Lists', 'Median of a Data Stream'],
  },
  {
    id: 'tries',
    title: 'Tries',
    blurb: 'Prefix trees for fast string lookup and autocomplete.',
    goals: ['Insert and search words', 'Answer prefix queries', 'Build autocomplete'],
    viz: 'Letters branching out of a root, with each word lit up along its path.',
    lessons: ['Trie Structure', 'Insert', 'Search', 'Prefix Search', 'Autocomplete', 'Word Search II', 'XOR Trie'],
  },
  {
    id: 'graphs',
    title: 'Graphs',
    blurb: 'Nodes and edges: traversal, shortest paths, spanning trees and ordering.',
    goals: ['Represent graphs as lists and matrices', 'Run BFS and DFS and know what each is for', 'Apply Dijkstra, Bellman-Ford, Floyd-Warshall, Prim and Kruskal'],
    viz: 'Interconnected 3D nodes with visited sets, queues and call stacks shown beside the graph.',
    lessons: ['Graph Representations', 'Adjacency List', 'Adjacency Matrix', 'BFS', 'DFS', 'Connected Components', 'Cycle Detection', 'Topological Sorting', 'Dijkstra', 'Bellman-Ford', 'Floyd-Warshall', 'Minimum Spanning Tree', "Prim's Algorithm", "Kruskal's Algorithm", 'Bipartite Check', 'Strongly Connected Components', 'Number of Islands'],
  },
  {
    id: 'greedy',
    title: 'Greedy Algorithms',
    blurb: 'Make the locally best choice and prove it is globally safe.',
    goals: ['State a greedy choice and an exchange argument', 'Schedule intervals and jobs', 'Recognize when greedy fails'],
    viz: 'Sorted intervals on a timeline with selected and rejected choices lighting up.',
    lessons: ['Greedy Principles', 'Activity Selection', 'Interval Scheduling', 'Fractional Knapsack', 'Job Sequencing', 'Huffman Coding', 'Minimum Platforms', 'Jump Game', 'Gas Station'],
  },
  {
    id: 'dp',
    title: 'Dynamic Programming',
    blurb: 'Solve overlapping subproblems once and reuse the answers.',
    goals: ['Move from recursion to memoization to tabulation', 'Define states and transitions', 'Recognize knapsack, sequence and grid patterns'],
    viz: 'A DP table filling cell by cell, with arrows from the cells each value depends on.',
    lessons: ['Recursion to DP', 'Memoization', 'Tabulation', 'Fibonacci DP', 'Climbing Stairs', 'House Robber', '0/1 Knapsack', 'Coin Change', 'Longest Common Subsequence', 'Longest Increasing Subsequence', 'Edit Distance', 'Grid DP', 'Unique Paths', 'Tree DP', 'Bitmask DP', 'Partition Equal Subset Sum', 'Matrix Chain Multiplication'],
  },
  {
    id: 'bits',
    title: 'Bit Manipulation',
    blurb: 'Work directly with the binary representation of integers.',
    goals: ['Use AND, OR, XOR, NOT and shifts', 'Count and test bits', 'Enumerate subsets with bitmasks'],
    viz: 'Rows of switches that flip as operators are applied.',
    lessons: ['Binary Representation', 'AND, OR, XOR and NOT', 'Shifts', 'Check a Set Bit', 'Count Set Bits', 'Power of Two', 'Single Number', 'Subsets with Bitmasks', 'Swap Without a Temporary'],
  },
  {
    id: 'dsu',
    title: 'Disjoint Set Union',
    blurb: 'Track connected groups with near-constant-time union and find.',
    goals: ['Implement union and find', 'Apply union by rank and path compression', 'Use DSU for connectivity and Kruskal'],
    viz: 'Clusters of nodes that merge, with parent links flattening on path compression.',
    lessons: ['Union Find Basics', 'Union by Rank', 'Path Compression', 'Connected Components with DSU', 'Cycle Detection in Undirected Graphs', 'Kruskal with DSU', 'Accounts Merge'],
  },
  {
    id: 'segment-trees',
    title: 'Segment Trees',
    blurb: 'Answer range queries and handle updates in O(log n).',
    goals: ['Build and query a segment tree', 'Apply point and range updates', 'Use lazy propagation'],
    viz: 'A tree over an array where a query highlights the covering nodes.',
    lessons: ['Segment Tree Structure', 'Build', 'Range Query', 'Point Update', 'Lazy Propagation', 'Range Update', 'Range Minimum Query'],
  },
  {
    id: 'fenwick',
    title: 'Fenwick Trees',
    blurb: 'A compact structure for prefix sums with updates.',
    goals: ['Use the lowbit trick', 'Do point updates and prefix queries', 'Count inversions'],
    viz: 'Index ranges drawn as stacked bars that show which cells each tree node covers.',
    lessons: ['BIT Structure', 'The Lowbit Trick', 'Point Update', 'Prefix Query', 'Range Query', 'Counting Inversions', '2D Fenwick Tree'],
  },
  {
    id: 'patterns',
    title: 'Advanced Problem-Solving Patterns',
    blurb: 'Recognize which technique a new problem calls for.',
    goals: ['Map problem statements to patterns', 'Combine two techniques in one solution', 'Plan an interview solution under time pressure'],
    viz: 'A pattern map that routes a problem statement to the structure and algorithm that solves it.',
    lessons: ['Pattern Recognition Guide', 'Monotonic Patterns', 'Interval Patterns', 'Top K Pattern', 'Cyclic Sort', 'Divide and Conquer', 'Meet in the Middle', 'Grid BFS', 'Interview Strategy'],
  },
]
