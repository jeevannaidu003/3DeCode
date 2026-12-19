import type { PyLesson } from '../pyLesson'
import { arr, mk, txt } from './kit'

const LEG = [{ color: '#6f7a8c', label: 'Trie node' }, { color: '#2ee59d', label: 'End of a word' }, { color: '#ffb020', label: 'Node being visited' }]
const tr = { scene: 'trie' as const, legend: LEG }
const W = txt('words', 'Words (letters a, b, c; separated by spaces)', 1, 16, ' ')
const WL = (extra: string) => `Words (letters a, b, c). ${extra}`
void WL
const CLEAN = '_W = [\'\'.join(c for c in w if c in "abc") for w in WORDS.split()]\n_W = [w for w in _W if w]\nif not _W:\n    _W = ["a"]\n'
const NEWTRIE = 'end = [0] * 16\nkids = [0] * 48\n_n = [1]\ndef _ins(word):\n    node = 0\n    for ch in word:\n        c = ord(ch) - 97\n        if kids[node * 3 + c] == 0:\n            kids[node * 3 + c] = _n[0]\n            _n[0] += 1\n        node = kids[node * 3 + c]\n    end[node] = 1\n'
const PRE = (list: string) => `${CLEAN}${NEWTRIE}for _w in ${list}:\n    _ins(_w)\n`
const PW = [
  { label: 'Shared prefixes', values: { words: 'abc abb ba bc a' } },
  { label: 'Distinct branches', values: { words: 'a b c ab' } },
  { label: 'One word', values: { words: 'cab' } },
  { label: 'Duplicate words', values: { words: 'ab ab abc' } },
]
const SEARCHP = [
  { label: 'Word present', values: { words: 'abc ab ba ab' } },
  { label: 'Only a prefix of a word', values: { words: 'abc ab ba abc'.replace(' abc', ' ab').replace('abc ab ba ab', 'abc ba ab') } },
  { label: 'Absent word', values: { words: 'abc ba cc' } },
  { label: 'Longer than any stored word', values: { words: 'ab abcc' } },
]
const PREFIXP = [
  { label: 'Prefix present', values: { words: 'abc abb ba ab' } },
  { label: 'Prefix absent', values: { words: 'abc abb ba cb' } },
  { label: 'Whole word as prefix', values: { words: 'abc abb abc' } },
  { label: 'Single letter', values: { words: 'abc abb ba b' } },
]
const TREF = (form: string) => `${CLEAN}_stored = _W[:-1]\n_t = _W[-1]\n${form}`
const KW = [{ name: 'end' }, { name: 'kids' }]
const NODE = [{ name: 'node', row: 0 }]

export const batchFPy: PyLesson[] = [
  mk({
    ...tr, cat: 'tries', title: 'Trie Structure',
    tagline: 'A trie stores words letter by letter in a tree: words with a common prefix share the same path.',
    inputs: [W], defaults: { words: 'abc abb ba bc a' }, presets: PW,
    source: ['def build(words, kids, end):', '    count = 1', '    for word in words:', '        node = 0', '        for ch in word:', '            c = ord(ch) - 97', '            if kids[node * 3 + c] == 0:', '                kids[node * 3 + c] = count', '                count += 1', '            node = kids[node * 3 + c]', '        end[node] = 1', '    return count'],
    driver: `${CLEAN}OUT = build(_W, [0] * 48, [0] * 16)`,
    ref: `${CLEAN}OUT = len({w[:k] for w in _W for k in range(len(w) + 1)})`,
    rows: KW, ptrs: NODE,
    explain: { 2: 'count is the next free node number (node 0 is the root, an empty prefix).', 3: 'Insert every word.', 4: 'Each word starts at the root.', 5: 'Follow its letters one by one.', 6: 'Convert the letter to 0 (a), 1 (b) or 2 (c): the column of the child table.', 7: 'kids[node x 3 + c] is the child of this node along letter c. 0 means "no such child yet".', 8: 'Create the missing child: the next free node number.', 9: 'One more node exists.', 10: 'Step down into the child (new or already existing: shared prefixes reuse nodes).', 11: 'Mark the last node: a word ends here (green).', 12: 'The total number of nodes, including the root.' },
    what: ['A trie (prefix tree) is a tree where each edge is a letter and each root-to-node path spells a prefix. Words that share a prefix share the same path, so "abc", "abb" and "ab" reuse the nodes for "a" and "ab". A node flagged as an end marks a complete word.', 'Here the trie lives in two arrays: kids is a table with 3 slots per node (letters a, b, c) holding the child node number (0 = none), and end flags word endings. Lookups cost O(length of the word), independent of how many words are stored. The trade-off is memory: up to alphabet-size links per node.'],
    idea: 'A dictionary where you flip pages letter by letter instead of scanning every word.',
    mistakes: ['Forgetting the end marker: "ab" would be indistinguishable from a prefix of "abc".', 'Creating a new node even when the child already exists.'],
    cx: [['Build', 'O(total letters)', ''], ['Space', 'O(total letters x alphabet)', 'Worst case, no shared prefixes.']],
    qs: [['Easy', 'Dry run', 'Nodes for "ab" and "ac"?', 'Shared a.', '4: root, a, ab, ac.'], ['Easy', 'Conceptual', 'What does the end flag mean?', 'Word.', 'A stored word finishes at this node.'], ['Medium', 'Conceptual', 'Trie vs hash set?', 'Prefix queries.', 'A trie answers prefix queries and ordered listing; a hash set only exact membership.'], ['Medium', 'Interview', 'Space optimisation?', 'Dictionary children.', 'Store children in a dict (or compressed radix tree) instead of a full table.']],
  }),

  mk({
    ...tr, cat: 'tries', title: 'Insert',
    tagline: 'Insert one more word into an existing trie: follow the path, creating only the missing nodes.',
    inputs: [W], defaults: { words: 'abc abb ba abd'.replace('abd', 'bb') }, presets: PW,
    source: ['def insert(word, kids, end, count):', '    node = 0', '    for ch in word:', '        c = ord(ch) - 97', '        if kids[node * 3 + c] == 0:', '            kids[node * 3 + c] = count[0]', '            count[0] += 1', '        node = kids[node * 3 + c]', '    end[node] = 1', '    return count[0]'],
    driver: `${PRE('_W[:-1]')}OUT = insert(_W[-1], kids, end, _n)`,
    ref: `${CLEAN}OUT = len({w[:k] for w in _W for k in range(len(w) + 1)})`,
    rows: KW, ptrs: NODE,
    explain: { 2: 'Start at the root.', 3: 'Walk the letters of the new word.', 4: 'Letter to column 0, 1 or 2.', 5: 'Is there already a child for this letter?', 6: 'No: create one with the next free node number.', 7: 'The trie grew by one node.', 8: 'Move down into the child.', 9: 'Flag the last node as the end of a word.', 10: 'Total nodes now.' },
    what: ['Insertion walks the word from the root. For each letter, follow the existing child if there is one, otherwise create it. When the letters run out, mark the final node as a word end. If the word (or a longer word containing it) was already present, nothing new is created: only the end flag may change.', 'The last word of your list is the one inserted here, into a trie already holding the others. Cost is O(L) for a word of length L, regardless of the number of stored words.'],
    idea: 'Follow the trail; only lay new road where the trail runs out.',
    mistakes: ['Overwriting an existing child (losing a whole subtree).', 'Not setting the end flag when the word is a prefix of an existing one.'],
    cx: [['Time', 'O(L)', 'L = word length.'], ['Space', 'O(L)', 'At most L new nodes.']],
    qs: [['Easy', 'Dry run', 'Insert "ab" when "abc" exists?', 'Path exists.', 'No new nodes; just flag the node after "ab" as an end.'], ['Easy', 'Conceptual', 'Cost?', 'Length.', 'O(L).'], ['Medium', 'Conceptual', 'Duplicates?', 'Idempotent.', 'Inserting a stored word again changes nothing (or can bump a counter).'], ['Medium', 'Coding', 'Count word frequency.', 'Counter.', 'Replace the flag by a counter incremented at the end node.']],
  }),

  mk({
    ...tr, cat: 'tries', title: 'Search',
    tagline: 'Is the word stored? Follow its letters; it must exist and the last node must be flagged as a word end.',
    inputs: [W], defaults: { words: 'abc ab ba ab' }, presets: SEARCHP,
    source: ['def search(word, kids, end):', '    node = 0', '    for ch in word:', '        node = kids[node * 3 + ord(ch) - 97]', '        if node == 0:', '            return 0', '    return end[node]'],
    driver: `${PRE('_W[:-1]')}OUT = search(_W[-1], kids, end)`,
    ref: TREF('OUT = 1 if _t in _stored else 0'),
    rows: KW, ptrs: NODE,
    explain: { 2: 'Start at the root.', 3: 'Follow the letters of the word to look up (the last word of the list).', 4: 'Jump to the child along this letter.', 5: 'No such child (0)?', 6: 'The path breaks: the word is not in the trie.', 7: 'The path exists; the word is stored only if a word ends exactly here (a node can be just a prefix).' },
    what: ['Search follows the word\'s letters from the root. If a child is missing the word is absent. If the path exists, it is a stored word only when the final node carries the end flag; otherwise the word is merely a prefix of other words.', 'The cost is O(L), independent of the number of words. The last word of the list is the one looked up in the trie built from the others.'],
    idea: 'Follow the letters like a path of stepping stones; being on the path is not the same as the word being finished there.',
    mistakes: ['Returning True just because the path exists (confusing prefix and word).'],
    cx: [['Time', 'O(L)', ''], ['Space', 'O(1)', '']],
    qs: [['Easy', 'Dry run', '"ab" in a trie holding only "abc"?', 'Prefix only.', 'Not found: the node after "ab" is not an end.'], ['Easy', 'Conceptual', 'Why the end flag?', 'Prefix vs word.', 'To separate whole words from prefixes.'], ['Medium', 'Conceptual', 'Cost vs a hash set?', 'Same.', 'Both O(L): the hash must read the whole word too.'], ['Medium', 'Interview', 'Wildcard search?', 'Branch.', 'Recurse into all children when the pattern letter is ".".']],
  }),

  mk({
    ...tr, cat: 'tries', title: 'Prefix Search',
    tagline: 'Does any stored word start with this prefix? Just walk the path: no end flag needed.',
    inputs: [W], defaults: { words: 'abc abb ba ab' }, presets: PREFIXP,
    source: ['def starts_with(prefix, kids, end):', '    node = 0', '    for ch in prefix:', '        node = kids[node * 3 + ord(ch) - 97]', '        if node == 0:', '            return 0', '    return 1'],
    driver: `${PRE('_W[:-1]')}OUT = starts_with(_W[-1], kids, end)`,
    ref: TREF('OUT = 1 if any(w.startswith(_t) for w in _stored) else 0'),
    rows: KW, ptrs: NODE,
    explain: { 2: 'Start at the root.', 3: 'Follow the letters of the prefix (the last word of the list).', 4: 'Move to the child for this letter.', 5: 'No child?', 6: 'No stored word has this prefix.', 7: 'The whole prefix exists as a path, so at least one stored word starts with it.' },
    what: ['Prefix search is where tries beat hash sets. To ask "does any word start with pre?" you only need to check that the path for pre exists; every node below it is the beginning of some stored word. No flag test is required.', 'This is the engine behind autocomplete, spell checkers and "starts with" filters. It costs O(L) for a prefix of L letters, no matter how many words are stored.'],
    idea: 'If the road exists, some destination lies down it.',
    mistakes: ['Requiring an end flag.', 'Scanning every stored word.'],
    cx: [['Time', 'O(L)', ''], ['Space', 'O(1)', '']],
    qs: [['Easy', 'Dry run', 'Prefix "a" with words "abc"?', 'Path.', 'Yes.'], ['Easy', 'Conceptual', 'Do we need the end flag?', 'No.', 'No: existence of the path is enough.'], ['Medium', 'Conceptual', 'Hash set equivalent?', 'Scan.', 'O(n x L): check every word.'], ['Medium', 'Interview', 'Count words with a prefix?', 'Counters.', 'Store a pass-through counter in each node.']],
  }),

  mk({
    ...tr, cat: 'tries', title: 'Autocomplete',
    tagline: 'Walk to the end of the typed prefix, then collect every word in the subtree below it.',
    inputs: [W], defaults: { words: 'abc abb ba ab a' }, presets: PREFIXP,
    source: ['def collect(node, path, kids, end, out):', '    if end[node] == 1:', '        out.append(path)', '    for c in range(3):', '        child = kids[node * 3 + c]', '        if child != 0:', '            collect(child, path + "abc"[c], kids, end, out)', '    return out', '', 'def autocomplete(prefix, kids, end):', '    node = 0', '    for ch in prefix:', '        node = kids[node * 3 + ord(ch) - 97]', '        if node == 0:', '            return []', '    return collect(node, prefix, kids, end, [])'],
    driver: `${PRE('_W[:-1]')}OUT = autocomplete(_W[-1], kids, end)`,
    ref: TREF('OUT = sorted(set(w for w in _stored if w.startswith(_t)))'),
    rows: [{ name: 'end' }, { name: 'kids' }], ptrs: NODE,
    explain: { 2: 'A word ends at this node?', 3: 'Report the word spelled by the path so far.', 4: 'Try each letter a, b, c in alphabetical order, so results come out sorted.', 5: 'The child along this letter.', 6: 'Does it exist?', 7: 'Recurse into it, extending the path by the letter.', 8: 'All completions below this node.', 11: 'Start at the root.', 12: 'Walk down the typed prefix.', 13: 'Next node along the letter.', 14: 'Path breaks?', 15: 'No stored word starts with the prefix: no suggestions.', 16: 'Collect every word in the subtree below the prefix node.' },
    what: ['Autocomplete has two phases: (1) walk down the trie along the typed prefix; (2) from that node, depth-first search the whole subtree and output every node flagged as a word end, carrying the path as text. Trying children in alphabetical order yields suggestions already sorted.', 'The cost is O(L + size of the answer). Real systems add ranking (frequency counters, top-k per node) and limit the number of suggestions. The last word of the list is the typed prefix.'],
    idea: 'Walk to the prefix, then shake the subtree and see which words fall out.',
    mistakes: ['Forgetting to include the prefix itself when it is a word.', 'Not carrying the path along the recursion.'],
    cx: [['Time', 'O(L + k)', 'k = size of the output subtree.'], ['Space', 'O(depth)', 'Recursion.']],
    qs: [['Easy', 'Dry run', 'Prefix "ab" with words ab, abc, abb?', 'Subtree.', '["ab", "abb", "abc"].'], ['Easy', 'Conceptual', 'Why alphabetical order?', 'Child order.', 'Visiting children a, b, c in order makes the output sorted.'], ['Medium', 'Conceptual', 'Top 3 suggestions?', 'Heap or counters.', 'Store the best k in each node or rank by frequency while collecting.'], ['Medium', 'Interview', 'Prefix not found?', 'Empty.', 'Return an empty list.']],
  }),

  mk({
    ...tr, cat: 'tries', title: 'Word Search II',
    tagline: 'Find dictionary words on a 2 x 2 letter grid: the trie prunes every path that spells no prefix.',
    inputs: [txt('grid', 'Grid letters (4 letters from a, b, c)', 4, 4), W], defaults: { grid: 'abca', words: 'abc ca bca acb' },
    presets: [{ label: 'Several words', values: { grid: 'abca', words: 'abc ca bca acb' } }, { label: 'No words fit', values: { grid: 'aaaa', words: 'ab bc' } }, { label: 'Dead-end pruning', values: { grid: 'abbc', words: 'abc bcb ac' } }, { label: 'Single letters', values: { grid: 'cabc', words: 'a b c' } }],
    source: ['def dfs(cell, node, word, used, grid, kids, end, found):', '    c = ord(grid[cell]) - 97', '    nxt = kids[node * 3 + c]', '    if nxt == 0:', '        return', '    word = word + grid[cell]', '    if end[nxt] == 1:', '        found.append(word)', '        end[nxt] = 2', '    used[cell] = 1', '    r = cell // 2', '    col = cell % 2', '    for step in (cell - 2, cell + 2, cell - 1, cell + 1):', '        if 0 <= step < 4 and abs(step // 2 - r) + abs(step % 2 - col) == 1 and used[step] == 0:', '            dfs(step, nxt, word, used, grid, kids, end, found)', '    used[cell] = 0'],
    driver: `${CLEAN}_G = ''.join(c for c in GRID if c in "abc")\n_G = (_G + "aaaa")[:4]\n${NEWTRIE}for _w in _W:\n    _ins(_w)\n_found = []\n_used = [0] * 4\nfor _s in range(4):\n    dfs(_s, 0, "", _used, _G, kids, end, _found)\nOUT = sorted(_found)`,
    ref: `${CLEAN}_G = ''.join(c for c in GRID if c in "abc")\n_G = (_G + "aaaa")[:4]\ndef _go(cell, seen, s):\n    s = s + _G[cell]\n    res = set()\n    if s in _W:\n        res.add(s)\n    seen = seen | {cell}\n    r, c = divmod(cell, 2)\n    for _n in range(4):\n        if _n not in seen and abs(_n // 2 - r) + abs(_n % 2 - c) == 1:\n            res |= _go(_n, seen, s)\n    return res\nOUT = sorted(set().union(*[_go(_s, frozenset(), "") for _s in range(4)]))`,
    rows: [{ name: 'end' }, { name: 'kids' }, { name: 'found' }], ptrs: NODE.map((p) => ({ ...p, name: 'nxt' })),
    explain: { 2: 'Letter in the current grid cell, as 0, 1 or 2.', 3: 'Move down the trie along that letter.', 4: 'No such branch: no dictionary word continues this way.', 5: 'Prune: abandon this whole path immediately instead of exploring neighbours.', 6: 'Extend the word being spelled.', 7: 'A dictionary word ends at this trie node?', 8: 'Found a word.', 9: 'Mark the node (2) so the same word is not reported twice.', 10: 'Mark this cell as used on the current path.', 11: 'Row of the cell in the 2 x 2 grid.', 12: 'Column of the cell.', 13: 'Try the cell above, below, left and right.', 14: 'Inside the grid, really adjacent, and not already used?', 15: 'Continue the path from the neighbour, one trie level deeper.', 16: 'Backtrack: free the cell for other paths.' },
    what: ['Searching a grid for many words one by one repeats a lot of work. Instead build a trie of all the words and run one DFS from each cell, walking the trie in step with the grid. The moment the current letters are not a prefix of any word (the trie has no child), the whole branch is pruned.', 'This is backtracking guided by a trie: mark the cell, explore neighbours, then unmark. Each cell may be used once per word. On a 2 x 2 grid the idea is easy to watch; the same code scales to larger boards (the LeetCode problem). The trie node pointer shows where in the dictionary the search currently is.'],
    idea: 'A walker on the grid with a second finger on the trie: both move together, and the walker stops when the trie says "no word starts this way".',
    mistakes: ['Searching word by word (repeats work).', 'Forgetting to unmark the cell on the way back.', 'Reporting a word twice.'],
    cx: [['Time', 'O(cells x 4 x 3^(L-1))', 'Pruned heavily by the trie.'], ['Space', 'O(total letters)', 'The trie.']],
    qs: [['Easy', 'Conceptual', 'Why a trie?', 'Prefix pruning.', 'It prunes paths that are not a prefix of any word.'], ['Easy', 'Dry run', 'Why mark used cells?', 'Reuse.', 'A cell may be used only once per word.'], ['Medium', 'Conceptual', 'Why mark found words?', 'Duplicates.', 'The same word may be reachable by several paths.'], ['Hard', 'Interview', 'Further optimisation?', 'Prune the trie.', 'Remove a trie branch once all its words have been found.']],
  }),

  mk({
    ...tr, cat: 'tries', title: 'XOR Trie',
    tagline: 'A binary trie of numbers: for each number follow the opposite bit at every level to maximise the XOR.',
    inputs: [arr({ id: 'nums', label: 'Numbers (0 to 15)', min: 2, max: 6, lo: 0, hi: 15 })], defaults: { nums: [3, 10, 5, 8, 2] },
    presets: [{ label: 'Classic', values: { nums: [3, 10, 5, 8, 2] } }, { label: 'Two numbers', values: { nums: [5, 10] } }, { label: 'Equal numbers', values: { nums: [7, 7, 7] } }, { label: 'Powers of two', values: { nums: [1, 2, 4, 8] } }],
    source: ['def max_xor(nums, kids, end):', '    count = 1', '    for x in nums:', '        node = 0', '        for b in range(3, -1, -1):', '            bit = x >> b & 1', '            if kids[node * 2 + bit] == 0:', '                kids[node * 2 + bit] = count', '                count += 1', '            node = kids[node * 2 + bit]', '    best = 0', '    for x in nums:', '        node = 0', '        cur = 0', '        for b in range(3, -1, -1):', '            bit = x >> b & 1', '            if kids[node * 2 + 1 - bit] != 0:', '                cur = cur | (1 << b)', '                node = kids[node * 2 + 1 - bit]', '            else:', '                node = kids[node * 2 + bit]', '        best = max(best, cur)', '    return best'],
    driver: 'OUT = max_xor(NUMS, [0] * 50, [0] * 25)',
    ref: 'OUT = max(a ^ b for a in NUMS for b in NUMS)',
    rows: [{ name: 'end' }, { name: 'kids' }, { name: 'nums' }],
    explain: { 2: 'Node 0 is the root; count is the next free node.', 3: 'Insert every number as a path of 4 bits.', 4: 'Start at the root.', 5: 'From the most significant bit (bit 3) down to bit 0.', 6: 'The current bit of the number.', 7: 'Missing child for this bit?', 8: 'Create it.', 9: 'One more node.', 10: 'Descend along the number\'s own bit.', 11: 'best is the largest XOR found.', 12: 'Query: for each number, look for the stored number that maximises XOR with it.', 13: 'Start at the root.', 14: 'cur builds the XOR value bit by bit.', 15: 'Same bit order, high to low.', 16: 'The bit of x.', 17: 'To get a 1 in the XOR we want a stored number with the opposite bit: does that branch exist?', 18: 'Yes: this bit of the XOR is 1.', 19: 'Take the opposite branch.', 20: 'Otherwise we must follow the same bit (XOR bit is 0).', 21: 'Follow it.', 22: 'Keep the best result.', 23: 'The maximum XOR of any two numbers.' },
    what: ['The maximum XOR of two numbers from a list would take O(n^2) pairs. A binary trie makes it O(n x bits): insert every number as a path of bits (most significant first). For each number x, walk the trie preferring, at every level, the branch whose bit differs from x\'s bit: that puts a 1 in the XOR at the highest possible positions, which matters most.', 'Higher bits dominate, so greedy choice per level is optimal. The trie here has two children per node (bit 0 / bit 1); the edge labels in the scene are 0 and 1. The same structure answers "XOR with a given value" queries and range-XOR problems.'],
    idea: 'Each bit is a fork in the road; always take the fork that differs from your own bit.',
    mistakes: ['Choosing the same bit (that gives 0 in the XOR).', 'Starting from the least significant bit.'],
    cx: [['Time', 'O(n x B)', 'B = number of bits.'], ['Space', 'O(n x B)', '']],
    qs: [['Easy', 'Dry run', 'XOR of 5 and 10?', '0101 ^ 1010.', '15.'], ['Easy', 'Conceptual', 'Why most significant bit first?', 'Weight.', 'A higher bit is worth more than all lower bits together.'], ['Medium', 'Conceptual', 'Brute force cost?', 'Pairs.', 'O(n^2).'], ['Medium', 'Interview', 'Max XOR subarray?', 'Prefix xor.', 'Use prefix XORs and the same trie.']],
  }),
]
void arr
