import type { PyLesson } from '../pyLesson'
import { arr, mk, num } from './kit'

const GL = [{ color: '#6f7a8c', label: 'Node' }, { color: '#ffb020', label: 'Node being handled' }]
const g = { scene: 'graph' as const, legend: GL }
const EDGES6 = arr({ id: 'edges', label: 'Edges as pairs a b a b (nodes 0 to 5); weight = (a + b) % 5 + 1', min: 2, max: 12, lo: 0, hi: 5 })
const S = num('s', 'Start node', 0, 5)
const P6 = [{ label: 'Square with a tail', values: { edges: [0, 1, 0, 2, 1, 3, 2, 3, 3, 4], s: 0 } }, { label: 'Two components', values: { edges: [0, 1, 1, 2, 3, 4, 4, 5], s: 0 } }, { label: 'Path', values: { edges: [0, 1, 1, 2, 2, 3, 3, 4, 4, 5], s: 0 } }, { label: 'Dense', values: { edges: [0, 1, 0, 2, 0, 3, 1, 2, 2, 3, 4, 5], s: 1 } }]
const ADJW = ['    adj = [[] for _ in range(n)]', '    for i in range(0, len(edges) - 1, 2):', '        a = edges[i]', '        b = edges[i + 1]', '        w = (a + b) % 5 + 1', '        adj[a].append((b, w))', '        adj[b].append((a, w))']
const EW: Record<number, string> = { 2: 'One neighbour list per node; each entry stores (neighbour, weight).', 3: 'Walk the edge pairs.', 4: 'First endpoint.', 5: 'Second endpoint.', 6: 'Weights are derived from the endpoints so every edge has a fixed weight 1 to 5.', 7: 'Record the edge a to b...', 8: '...and b to a (undirected).' }
const PYADJ = '_adj = [[] for _ in range(6)]\nfor _i in range(0, len(EDGES) - 1, 2):\n    _a, _b = EDGES[_i], EDGES[_i + 1]\n    _w = (_a + _b) % 5 + 1\n    _adj[_a].append((_b, _w))\n    _adj[_b].append((_a, _w))\n'
const DL = [{ color: '#6f7a8c', label: 'Parent pointer' }, { color: '#ffb020', label: 'Node being followed' }]
const EDGES8 = arr({ id: 'edges', label: 'Edges as pairs a b a b ... (nodes 0 to 7)', min: 2, max: 10, lo: 0, hi: 7 })
const P8 = [{ label: 'Chain', values: { edges: [0, 1, 1, 2, 2, 3, 3, 4] } }, { label: 'Two groups', values: { edges: [0, 1, 2, 3, 1, 3, 5, 6] } }, { label: 'Redundant edge', values: { edges: [0, 1, 1, 2, 0, 2] } }, { label: 'Single edge', values: { edges: [4, 5] } }]
const FIND = ['        while parent[a] != a:', '            a = parent[a]', '        while parent[b] != b:', '            b = parent[b]']

export const batchBPy: PyLesson[] = [
  mk({
    cat: 'dsu', title: 'Union by Rank', legend: DL,
    tagline: 'Attach the shorter tree under the taller one so trees stay shallow and finds stay fast.',
    inputs: [EDGES8], defaults: { edges: [0, 1, 1, 2, 2, 3, 3, 4] }, presets: P8,
    source: ['def union_all(parent, rank, edges):', '    for k in range(0, len(edges) - 1, 2):', '        a = edges[k]', '        b = edges[k + 1]', ...FIND, '        if a != b:', '            if rank[a] < rank[b]:', '                parent[a] = b', '            elif rank[a] > rank[b]:', '                parent[b] = a', '            else:', '                parent[b] = a', '                rank[a] += 1', '    return parent'],
    driver: 'OUT = union_all(list(range(8)), [0] * 8, EDGES)',
    check: '_n = 8\n_g = {i: [] for i in range(_n)}\n_e = EDGES[:len(EDGES) // 2 * 2]\nfor _k in range(0, len(_e), 2):\n    _g[_e[_k]].append(_e[_k + 1])\n    _g[_e[_k + 1]].append(_e[_k])\n_lab = {}\nfor _s in range(_n):\n    if _s in _lab:\n        continue\n    _st = [_s]\n    _lab[_s] = _s\n    while _st:\n        _u = _st.pop()\n        for _v in _g[_u]:\n            if _v not in _lab:\n                _lab[_v] = _s\n                _st.append(_v)\n_r = []\nfor _i in range(_n):\n    _x = _i\n    while OUT[_x] != _x:\n        _x = OUT[_x]\n    _r.append(_x)\nOK = all((_r[a] == _r[b]) == (_lab[a] == _lab[b]) for a in range(_n) for b in range(_n))',
    rows: [{ name: 'parent' }, { name: 'rank' }, { name: 'edges' }],
    explain: { 2: 'Process the edges in pairs.', 3: 'First endpoint.', 4: 'Second endpoint.', 5: 'Climb to the root of the first.', 6: 'Keep climbing.', 7: 'Climb to the root of the second.', 8: 'Keep climbing.', 9: 'Different roots: the sets must be merged.', 10: 'First root has the smaller rank (an upper bound on tree height)?', 11: 'Hang it under the taller tree: the height does not grow.', 12: 'Second root is the smaller one?', 13: 'Hang it under the first.', 14: 'Equal ranks: either way works...', 15: '...choose the first as the new root...', 16: '...and its rank grows by one, the only case that increases height.', 17: 'The parent array encodes the groups.' },
    what: ['Without care, repeated unions can build a long chain and make find O(n). Union by rank keeps a rank (an upper bound on tree height) per root and always attaches the lower-rank root under the higher-rank root. Height only increases when two equal-rank trees merge.', 'With union by rank the tree height is at most log2(n), so find is O(log n). Combined with path compression, operations become nearly constant (inverse Ackermann).'],
    idea: 'When two companies merge, the smaller org chart reports into the bigger one.',
    mistakes: ['Updating rank when the ranks differ.', 'Comparing ranks of non-root nodes.'],
    cx: [['find', 'O(log n)', 'Height bounded by log n.'], ['union', 'O(log n)', ''], ['Space', 'O(n)', 'parent and rank.']],
    qs: [['Easy', 'Conceptual', 'What does rank bound?', 'Height.', 'The height of the tree under a root.'], ['Easy', 'Dry run', 'Union two singletons: new rank?', 'Equal ranks.', 'The new root has rank 1.'], ['Medium', 'Conceptual', 'Max height with union by rank?', 'Doubling.', 'log2(n).'], ['Medium', 'Interview', 'Union by size instead?', 'Equivalent.', 'Attach the smaller set under the larger: same log n guarantee.']],
  }),

  mk({
    cat: 'dsu', title: 'Connected Components with DSU', legend: DL,
    tagline: 'Start with n sets; every successful union merges two and lowers the count by one.',
    inputs: [EDGES8], defaults: { edges: [0, 1, 2, 3, 1, 3, 5, 6] }, presets: P8,
    source: ['def count_groups(parent, edges, count):', '    for k in range(0, len(edges) - 1, 2):', '        a = edges[k]', '        b = edges[k + 1]', ...FIND, '        if a != b:', '            parent[a] = b', '            count[0] -= 1', '    return count[0]'],
    driver: 'OUT = count_groups(list(range(8)), EDGES, [8])',
    ref: '_e = EDGES[:len(EDGES) // 2 * 2]\n_g = {i: set() for i in range(8)}\nfor _k in range(0, len(_e), 2):\n    _g[_e[_k]].add(_e[_k + 1])\n    _g[_e[_k + 1]].add(_e[_k])\n_seen = set()\nOUT = 0\nfor _s in range(8):\n    if _s not in _seen:\n        OUT += 1\n        _st = [_s]\n        _seen.add(_s)\n        while _st:\n            _u = _st.pop()\n            for _v in _g[_u]:\n                if _v not in _seen:\n                    _seen.add(_v)\n                    _st.append(_v)',
    rows: [{ name: 'parent' }, { name: 'edges' }, { name: 'count' }],
    explain: { 2: 'Take edges in pairs.', 3: 'First endpoint.', 4: 'Second endpoint.', 5: 'Find the first root.', 6: 'Climb.', 7: 'Find the second root.', 8: 'Climb.', 9: 'Different roots: two separate groups are about to become one.', 10: 'Merge them.', 11: 'One fewer group.', 12: 'What remains is the number of connected components.' },
    what: ['With n isolated nodes there are n components. Each edge that joins two different sets merges them and reduces the component count by one; an edge inside a set changes nothing. After all edges, count is the number of components, found in near-linear time without any graph traversal.', 'This is the standard tool for "number of provinces", dynamic connectivity where edges arrive over time, and networks that only grow.'],
    idea: 'Every successful handshake between strangers from different clubs merges two clubs into one.',
    mistakes: ['Decrementing for redundant edges.', 'Counting roots incorrectly if parents were not fully resolved.'],
    cx: [['Time', 'O(E x alpha(n))', 'Nearly linear.'], ['Space', 'O(n)', '']],
    qs: [['Easy', 'Dry run', '8 nodes, edges (0,1), (1,2): components?', '8 - 2.', '6.'], ['Easy', 'Conceptual', 'Redundant edge effect?', 'Same set.', 'No change in the count.'], ['Medium', 'Conceptual', 'Why DSU over DFS here?', 'Online.', 'It handles edges arriving one at a time.'], ['Medium', 'Interview', 'Provinces problem?', 'Matrix.', 'Union cities with a 1 in the matrix, return the final count.']],
  }),

  mk({
    cat: 'dsu', title: 'Cycle Detection in Undirected Graphs', legend: DL,
    tagline: 'An edge whose endpoints are already in the same set closes a cycle.',
    inputs: [EDGES8], defaults: { edges: [0, 1, 1, 2, 2, 0] },
    presets: [{ label: 'Triangle', values: { edges: [0, 1, 1, 2, 2, 0] } }, { label: 'No cycle', values: { edges: [0, 1, 1, 2, 2, 3, 4, 5] } }, { label: 'Square', values: { edges: [0, 1, 1, 2, 2, 3, 3, 0] } }, { label: 'Two trees', values: { edges: [0, 1, 2, 3, 3, 4] } }],
    source: ['def has_cycle(parent, edges):', '    for k in range(0, len(edges) - 1, 2):', '        a = edges[k]', '        b = edges[k + 1]', ...FIND, '        if a == b:', '            return 1', '        parent[a] = b', '    return 0'],
    driver: 'OUT = has_cycle(list(range(8)), EDGES)',
    ref: '_p = list(range(8))\ndef _f(x):\n    return x if _p[x] == x else _f(_p[x])\nOUT = 0\nfor _k in range(0, len(EDGES) - 1, 2):\n    _a, _b = _f(EDGES[_k]), _f(EDGES[_k + 1])\n    if _a == _b:\n        OUT = 1\n        break\n    _p[_a] = _b',
    rows: [{ name: 'parent' }, { name: 'edges' }],
    explain: { 2: 'Add the edges one at a time.', 3: 'First endpoint.', 4: 'Second endpoint.', 5: 'Find the root of a.', 6: 'Climb.', 7: 'Find the root of b.', 8: 'Climb.', 9: 'Same root: a and b were already connected by another path, so this edge completes a cycle.', 10: 'Cycle found.', 11: 'Different sets: the edge is safe; merge them.', 12: 'Every edge joined two different sets: the graph is a forest.' },
    what: ['Build the graph edge by edge with union-find. An edge between two nodes that already share a root closes a loop, because those nodes were already connected. If every edge merges two different sets, the graph is a forest (no cycles).', 'This is simpler than DFS with parent tracking and is the core test inside Kruskal\'s algorithm. It only works for undirected graphs.'],
    idea: 'Two people already in the same friend group being introduced "for the first time" means a loop of friendships.',
    mistakes: ['Using DSU on directed graphs.', 'Comparing the nodes themselves rather than their roots.'],
    cx: [['Time', 'O(E x alpha(n))', ''], ['Space', 'O(n)', '']],
    qs: [['Easy', 'Dry run', 'Edges (0,1), (1,2), (0,2)?', 'Third closes.', 'Cycle: yes.'], ['Easy', 'Conceptual', 'What marks a cycle?', 'Roots.', 'Both endpoints share a root.'], ['Medium', 'Conceptual', 'Edges in a forest of n nodes and c trees?', 'n - c.', 'n - c edges.'], ['Medium', 'Interview', 'Redundant Connection?', 'Last edge.', 'Return the first edge that joins two nodes of one set.']],
  }),

  mk({
    ...g, cat: 'graphs', title: 'Dijkstra',
    tagline: 'Shortest paths with positive weights: always finalise the closest unfinished node using a heap.',
    inputs: [EDGES6, S], defaults: { edges: [0, 1, 0, 2, 1, 3, 2, 3, 3, 4], s: 0 }, presets: P6,
    source: ['def dijkstra(n, edges, s, dist, heap):', ...ADJW, '    dist[s] = 0', '    while heap:', '        x = heapq.heappop(heap)', '        d = x // 10', '        u = x % 10', '        if d > dist[u]:', '            continue', '        for v, w in adj[u]:', '            if d + w < dist[v]:', '                dist[v] = d + w', '                heapq.heappush(heap, (d + w) * 10 + v)', '    return dist'],
    driver: 'import heapq\nOUT = dijkstra(6, EDGES, S, [99] * 6, [S])',
    ref: PYADJ + '_d = [99] * 6\n_d[S] = 0\nfor _ in range(6):\n    for _u in range(6):\n        for _v, _w in _adj[_u]:\n            if _d[_u] + _w < _d[_v]:\n                _d[_v] = _d[_u] + _w\nOUT = _d',
    rows: [{ name: 'dist', label: 'dist (99 = unreachable so far)', carry: true }, { name: 'edges' }, { name: 'heap', label: 'heap (distance x 10 + node)' }],
    explain: { ...EW, 9: 'The start node is at distance 0.', 10: 'The heap holds candidate (distance, node) pairs, smallest distance first.', 11: 'Take the closest unfinished candidate: its distance is final.', 12: 'Decode the distance.', 13: 'Decode the node.', 14: 'An outdated entry (we later found a shorter way)?', 15: 'Skip it.', 16: 'Try each outgoing edge.', 17: 'Is going through u shorter than the best known route to v?', 18: 'Update the best distance.', 19: 'Queue v with its new distance.', 20: 'Shortest distances from the start (99 means unreachable).' },
    what: ['Dijkstra finds the shortest path from one node to all others in a graph with non-negative weights. Keep tentative distances; repeatedly take the unfinished node with the smallest distance (from a min-heap), and relax its edges: if going through it improves a neighbour, update and push the neighbour.', 'The first time a node is popped its distance is final, because every other route goes through nodes at least as far. It fails with negative edges (use Bellman-Ford). With a heap it runs in O((V + E) log V). Weights here are (a + b) % 5 + 1.'],
    idea: 'Spread outward like a flood, always extending the shortest known frontier.',
    mistakes: ['Negative weights.', 'Not skipping stale heap entries (still correct but slower).', 'Using a plain queue (that is BFS).'],
    cx: [['Time', 'O((V + E) log V)', 'With a binary heap.'], ['Space', 'O(V + E)', '']],
    qs: [['Easy', 'Conceptual', 'Why heap?', 'Smallest first.', 'To get the closest unfinished node quickly.'], ['Easy', 'Dry run', 'Direct edge weight 3, other route 2 + 2?', 'Compare.', 'Direct route wins: 3.'], ['Medium', 'Conceptual', 'Why no negative edges?', 'Finality.', 'A later negative edge could improve a node already finalised.'], ['Medium', 'Interview', 'Recover the path?', 'Parents.', 'Store prev[v] = u whenever dist[v] improves.']],
  }),

  mk({
    ...g, cat: 'graphs', title: 'Bellman-Ford',
    tagline: 'Relax every edge n - 1 times; works with negative weights and reveals negative cycles.',
    inputs: [arr({ id: 'edges', label: 'Directed edges a to b (nodes 0 to 5); weight = (a + 2b) % 7 - 2', min: 2, max: 12, lo: 0, hi: 5 }), S], defaults: { edges: [0, 1, 1, 2, 0, 3, 3, 2, 2, 4], s: 0 },
    presets: [{ label: 'Small DAG', values: { edges: [0, 1, 1, 2, 0, 3, 3, 2, 2, 4], s: 0 } }, { label: 'Chain', values: { edges: [0, 1, 1, 2, 2, 3, 3, 4, 4, 5], s: 0 } }, { label: 'Unreachable nodes', values: { edges: [0, 1, 1, 2], s: 0 } }, { label: 'Fan-out', values: { edges: [0, 1, 0, 2, 0, 3, 0, 4, 0, 5], s: 0 } }],
    source: ['def bellman_ford(n, edges, s, dist):', '    dist[s] = 0', '    for round in range(n - 1):', '        for i in range(0, len(edges) - 1, 2):', '            a = edges[i]', '            b = edges[i + 1]', '            w = (a + 2 * b) % 7 - 2', '            if dist[a] != 99 and dist[a] + w < dist[b]:', '                dist[b] = dist[a] + w', '    return dist'],
    driver: 'OUT = bellman_ford(6, EDGES, S, [99] * 6)',
    ref: '_d = [99] * 6\n_d[S] = 0\nfor _ in range(5):\n    for _i in range(0, len(EDGES) - 1, 2):\n        _a, _b = EDGES[_i], EDGES[_i + 1]\n        _w = (_a + 2 * _b) % 7 - 2\n        if _d[_a] != 99 and _d[_a] + _w < _d[_b]:\n            _d[_b] = _d[_a] + _w\nOUT = _d',
    rows: [{ name: 'dist', label: 'dist (99 = unreachable so far)', carry: true }, { name: 'edges' }],
    explain: { 2: 'The start is at distance 0.', 3: 'A shortest path uses at most n - 1 edges, so n - 1 rounds suffice.', 4: 'Each round, try every edge.', 5: 'Edge start.', 6: 'Edge end.', 7: 'Weights are derived from the endpoints and may be negative (-2 to 4).', 8: 'Relax: reachable start and a shorter route to the end?', 9: 'Improve the best known distance.', 10: 'Shortest distances (99 = unreachable). A further round that still improved something would reveal a negative cycle.' },
    what: ['Bellman-Ford handles negative edge weights. It repeats n - 1 times: relax every edge, i.e. if dist[a] + w < dist[b] then update dist[b]. After round r, every shortest path using at most r edges is correct, and shortest paths have at most n - 1 edges.', 'If an extra n-th round still improves a distance, the graph has a negative cycle reachable from the start and shortest paths are undefined. It costs O(V x E), slower than Dijkstra, but more general.'],
    idea: 'Keep asking every road "can you improve anyone\'s best known time?" until nothing can.',
    mistakes: ['Relaxing from unreachable (infinite) nodes.', 'Ignoring negative cycles.'],
    cx: [['Time', 'O(V x E)', ''], ['Space', 'O(V)', '']],
    qs: [['Easy', 'Conceptual', 'Why n - 1 rounds?', 'Path length.', 'A shortest path has at most n - 1 edges.'], ['Easy', 'Dry run', 'Edge 0 to 1 weight -1 from start 0?', 'Add.', 'dist[1] = -1.'], ['Medium', 'Conceptual', 'Detect a negative cycle?', 'Extra round.', 'If round n still relaxes an edge, a negative cycle exists.'], ['Medium', 'Interview', 'Dijkstra vs Bellman-Ford?', 'Weights.', 'Dijkstra is faster but needs non-negative weights.']],
  }),

  mk({
    ...g, cat: 'graphs', title: "Prim's Algorithm",
    tagline: 'Grow a minimum spanning tree from one node, always adding the cheapest edge that reaches a new node.',
    inputs: [EDGES6, S], defaults: { edges: [0, 1, 0, 2, 1, 3, 2, 3, 3, 4], s: 0 }, presets: P6,
    source: ["def prim(n, edges, s, seen, heap):", ...ADJW, '    total = 0', '    while heap:', '        x = heapq.heappop(heap)', '        w = x // 10', '        u = x % 10', '        if seen[u] == 1:', '            continue', '        seen[u] = 1', '        total += w', '        for v, wt in adj[u]:', '            if seen[v] == 0:', '                heapq.heappush(heap, wt * 10 + v)', '    return total'],
    driver: 'import heapq\nOUT = prim(6, EDGES, S, [0] * 6, [S])',
    ref: PYADJ + '_reach = {S}\n_st = [S]\nwhile _st:\n    _u = _st.pop()\n    for _v, _w in _adj[_u]:\n        if _v not in _reach:\n            _reach.add(_v)\n            _st.append(_v)\n_es = sorted({((EDGES[_i] + EDGES[_i + 1]) % 5 + 1, min(EDGES[_i], EDGES[_i + 1]), max(EDGES[_i], EDGES[_i + 1])) for _i in range(0, len(EDGES) - 1, 2) if EDGES[_i] in _reach})\n_p = {x: x for x in _reach}\ndef _f(x):\n    while _p[x] != x:\n        x = _p[x]\n    return x\nOUT = 0\nfor _w, _a, _b in _es:\n    if _f(_a) != _f(_b):\n        _p[_f(_a)] = _f(_b)\n        OUT += _w',
    rows: [{ name: 'seen', label: 'seen (1 = in the tree)', carry: true }, { name: 'edges' }, { name: 'heap', label: 'heap (edge weight x 10 + node)' }],
    explain: { ...EW, 9: 'total is the weight of the tree built so far.', 10: 'The heap holds candidate edges leading out of the tree, cheapest first.', 11: 'Take the cheapest candidate edge.', 12: 'Its weight.', 13: 'The node it reaches.', 14: 'Already in the tree?', 15: 'Skip: adding it would make a cycle.', 16: 'Add the node to the tree.', 17: 'Pay for the edge.', 18: 'Each edge from the new node to an outside node is now a candidate.', 19: 'Outside the tree?', 20: 'Queue the edge with its weight.', 21: 'Total weight of the minimum spanning tree of the start\'s component.' },
    what: ['A minimum spanning tree (MST) connects all nodes of a connected graph with the least total edge weight and no cycles. Prim grows one tree: start anywhere, and repeatedly add the cheapest edge that connects a tree node to a new node. A heap provides that cheapest edge.', 'It is correct because of the cut property: the cheapest edge leaving any set of nodes belongs to some MST. The algorithm looks like Dijkstra, but the key is the edge weight alone, not the path length. Cost O(E log V).'],
    idea: 'Expanding a road network: always build the cheapest road that reaches a new town.',
    mistakes: ['Pushing path length (Dijkstra) instead of the single edge weight.', 'Forgetting that it only spans the start\'s component.'],
    cx: [['Time', 'O(E log V)', ''], ['Space', 'O(V + E)', '']],
    qs: [['Easy', 'Conceptual', 'Edges in an MST of n nodes?', 'Tree.', 'n - 1.'], ['Easy', 'Dry run', 'Triangle weights 1, 2, 3: MST weight?', 'Two cheapest.', '3.'], ['Medium', 'Conceptual', 'Cut property?', 'Cheapest crossing edge.', 'The lightest edge across any cut is in some MST.'], ['Medium', 'Interview', 'Prim vs Kruskal?', 'Density.', 'Prim suits dense graphs; Kruskal suits sparse graphs and edge lists.']],
  }),

  mk({
    ...g, cat: 'graphs', title: "Kruskal's Algorithm",
    tagline: 'Sort the edges by weight and take each one unless it would form a cycle (checked with union-find).',
    inputs: [arr({ id: 'edges', label: 'Edges as pairs a b a b (nodes 0 to 5); weight = (a + b) % 5 + 1', min: 2, max: 12, lo: 0, hi: 5 })], defaults: { edges: [0, 1, 0, 2, 1, 3, 2, 3, 3, 4] },
    presets: P6.map((p) => ({ label: p.label, values: { edges: p.values.edges } })),
    source: ["def kruskal(order, edges, parent, total):", '    for x in order:', '        w = x // 100', '        a = x // 10 % 10', '        b = x % 10', '        while parent[a] != a:', '            a = parent[a]', '        while parent[b] != b:', '            b = parent[b]', '        if a != b:', '            parent[a] = b', '            total[0] += w', '    return total[0]'],
    driver: '_set = sorted({((EDGES[_i] + EDGES[_i + 1]) % 5 + 1) * 100 + min(EDGES[_i], EDGES[_i + 1]) * 10 + max(EDGES[_i], EDGES[_i + 1]) for _i in range(0, len(EDGES) - 1, 2) if EDGES[_i] != EDGES[_i + 1]})\nOUT = kruskal(_set, EDGES, list(range(6)), [0])',
    ref: 'import itertools\n_es = sorted({((EDGES[_i] + EDGES[_i + 1]) % 5 + 1, min(EDGES[_i], EDGES[_i + 1]), max(EDGES[_i], EDGES[_i + 1])) for _i in range(0, len(EDGES) - 1, 2) if EDGES[_i] != EDGES[_i + 1]})\n_best = None\nfor _r in range(len(_es) + 1):\n    for _c in itertools.combinations(_es, _r):\n        _p = list(range(6))\n        def _f(x):\n            while _p[x] != x:\n                x = _p[x]\n            return x\n        _ok = True\n        for _w, _a, _b in _c:\n            if _f(_a) == _f(_b):\n                _ok = False\n                break\n            _p[_f(_a)] = _f(_b)\n        if _ok:\n            _roots = len({_f(_x) for _x in range(6)})\n            _full = 6 - len(_c)\n            if _roots == _full:\n                pass\n_comp = list(range(6))\ndef _g(x):\n    while _comp[x] != x:\n        x = _comp[x]\n    return x\nfor _w, _a, _b in _es:\n    _comp[_g(_a)] = _g(_b)\n_cc = len({_g(_x) for _x in range(6)})\n_need = 6 - _cc\nOUT = None\nfor _c in itertools.combinations(_es, _need):\n    _p = list(range(6))\n    def _f2(x):\n        while _p[x] != x:\n            x = _p[x]\n        return x\n    _ok = True\n    for _w, _a, _b in _c:\n        if _f2(_a) == _f2(_b):\n            _ok = False\n            break\n        _p[_f2(_a)] = _f2(_b)\n    if _ok:\n        _t = sum(_x[0] for _x in _c)\n        OUT = _t if OUT is None else min(OUT, _t)\nif OUT is None:\n    OUT = 0',
    rows: [{ name: 'parent' }, { name: 'order', label: 'order (weight x 100 + a x 10 + b, sorted)' }, { name: 'total' }, { name: 'edges' }],
    explain: { 2: 'Go through the edges from cheapest to most expensive.', 3: 'Decode the weight.', 4: 'Decode the first endpoint.', 5: 'Decode the second endpoint.', 6: 'Find the root of a.', 7: 'Climb.', 8: 'Find the root of b.', 9: 'Climb.', 10: 'Different roots: the edge connects two separate pieces, so it is safe.', 11: 'Merge the pieces.', 12: 'Add the edge weight to the tree.', 13: 'Total weight of the minimum spanning tree (forest if the graph is disconnected).' },
    what: ['Kruskal builds the MST by sorting all edges by weight and scanning them in order: take an edge if its endpoints are in different components (union-find), otherwise skip it because it would make a cycle. Stop when n - 1 edges are taken.', 'The greedy choice is safe because the lightest edge that does not form a cycle always belongs to some MST. Sorting dominates: O(E log E). It works naturally on an edge list and on disconnected graphs, where it yields a minimum spanning forest.'],
    idea: 'Buy the cheapest cables first, skipping any cable that connects two already-linked offices.',
    mistakes: ['Forgetting the cycle test.', 'Sorting by endpoints instead of weight.'],
    cx: [['Time', 'O(E log E)', 'Sorting.'], ['Space', 'O(V + E)', '']],
    qs: [['Easy', 'Conceptual', 'When is an edge skipped?', 'Cycle.', 'When its endpoints share a root.'], ['Easy', 'Dry run', 'Weights 1, 2, 3 on a triangle?', 'Take two.', 'Take 1 and 2: total 3.'], ['Medium', 'Conceptual', 'Disconnected graph?', 'Forest.', 'It produces a minimum spanning forest.'], ['Medium', 'Interview', 'Min cost to connect points?', 'Edges between all pairs.', 'Build all pair distances and run Kruskal.']],
  }),

  mk({
    scene: 'bars', legend: [{ color: '#6f7a8c', label: 'd[i][j] (bar height = distance, 99 = none)' }, { color: '#ffb020', label: 'Cell being updated' }],
    cat: 'graphs', title: 'Floyd-Warshall',
    tagline: 'All-pairs shortest paths: for each middle node k, try routing every pair (i, j) through k.',
    inputs: [arr({ id: 'edges', label: 'Edges as pairs a b a b (nodes 0 to 3); weight = (a + b) % 4 + 1', min: 2, max: 8, lo: 0, hi: 3 })], defaults: { edges: [0, 1, 1, 2, 2, 3] },
    presets: [{ label: 'Path', values: { edges: [0, 1, 1, 2, 2, 3] } }, { label: 'Cycle', values: { edges: [0, 1, 1, 2, 2, 3, 3, 0] } }, { label: 'Two parts', values: { edges: [0, 1, 2, 3] } }, { label: 'Star', values: { edges: [0, 1, 0, 2, 0, 3] } }],
    source: ['def floyd(n, d):', '    for k in range(n):', '        for i in range(n):', '            for j in range(n):', '                if d[i * n + k] + d[k * n + j] < d[i * n + j]:', '                    d[i * n + j] = d[i * n + k] + d[k * n + j]', '    return d'],
    driver: '_d = [99] * 16\nfor _i in range(4):\n    _d[_i * 4 + _i] = 0\nfor _k in range(0, len(EDGES) - 1, 2):\n    _a, _b = EDGES[_k], EDGES[_k + 1]\n    if _a != _b:\n        _w = (_a + _b) % 4 + 1\n        _d[_a * 4 + _b] = min(_d[_a * 4 + _b], _w)\n        _d[_b * 4 + _a] = min(_d[_b * 4 + _a], _w)\nOUT = floyd(4, _d)',
    ref: '_d = [99] * 16\nfor _i in range(4):\n    _d[_i * 4 + _i] = 0\nfor _k in range(0, len(EDGES) - 1, 2):\n    _a, _b = EDGES[_k], EDGES[_k + 1]\n    if _a != _b:\n        _w = (_a + _b) % 4 + 1\n        _d[_a * 4 + _b] = min(_d[_a * 4 + _b], _w)\n        _d[_b * 4 + _a] = min(_d[_b * 4 + _a], _w)\nfor _ in range(4):\n    for _u in range(4):\n        for _v in range(4):\n            for _x in range(4):\n                if _d[_u * 4 + _v] + _d[_v * 4 + _x] < _d[_u * 4 + _x]:\n                    _d[_u * 4 + _x] = _d[_u * 4 + _v] + _d[_v * 4 + _x]\nOUT = _d',
    rows: [{ name: 'd', label: 'd (4 x 4 distances, row by row; 99 = no path)' }], ptrs: [{ name: 'k' }],
    explain: { 2: 'k is the allowed intermediate node: after round k, paths may pass through nodes 0..k.', 3: 'For every starting node i...', 4: '...and every end node j...', 5: 'Is going i to k to j shorter than the best known i to j?', 6: 'Then take the shortcut through k.', 7: 'd now holds the shortest distance between every pair (99 means no path).' },
    what: ['Floyd-Warshall computes shortest paths between all pairs of nodes using dynamic programming on the allowed intermediate nodes: d_k[i][j] = min(d_(k-1)[i][j], d_(k-1)[i][k] + d_(k-1)[k][j]). The outermost loop must be k.', 'It is O(n^3) time and O(n^2) space, short enough to write in an interview, and it handles negative edges (but not negative cycles). Here the 4 x 4 matrix is stored flat.'],
    idea: 'Gradually allow more cities as layover points and see which routes get shorter.',
    mistakes: ['Putting k as the innermost loop: wrong results.', 'Treating 99 as a real distance when summing (use a big INF).'],
    cx: [['Time', 'O(n^3)', ''], ['Space', 'O(n^2)', '']],
    qs: [['Easy', 'Conceptual', 'Which loop goes outermost?', 'Intermediate node.', 'k.'], ['Easy', 'Dry run', 'd[0][1] = 2, d[1][2] = 3, d[0][2] = 9: after k = 1?', 'Sum.', 'd[0][2] = 5.'], ['Medium', 'Conceptual', 'When prefer Dijkstra n times?', 'Sparse.', 'For sparse graphs with non-negative weights.'], ['Medium', 'Interview', 'Detect a negative cycle?', 'Diagonal.', 'A negative d[i][i] after the run.']],
  }),

  mk({
    cat: 'greedy', title: 'Fractional Knapsack', scene: 'rail', legend: [{ color: '#6f7a8c', label: 'Item' }, { color: '#ffb020', label: 'Item being taken' }],
    tagline: 'Take items in order of value per weight; split the last one if it does not fit.',
    inputs: [arr({ id: 'weights', label: 'Item weights (value = (7 x weight) % 10 + 1)', min: 1, max: 6, lo: 1, hi: 9 }), num('cap', 'Capacity', 1, 30)], defaults: { weights: [5, 3, 8, 2, 6], cap: 12 },
    presets: [{ label: 'Five items', values: { weights: [5, 3, 8, 2, 6], cap: 12 } }, { label: 'Everything fits', values: { weights: [2, 3], cap: 20 } }, { label: 'Tiny capacity', values: { weights: [4, 6, 8], cap: 3 } }, { label: 'Single item', values: { weights: [9], cap: 4 } }],
    source: ['def knapsack(order, weights, cap, taken):', '    total = 0', '    for i in order:', '        w = weights[i]', '        v = (7 * w) % 10 + 1', '        if cap >= w:', '            cap -= w', '            total += v * 100', '            taken.append(w)', '        else:', '            total += v * 100 * cap // w', '            cap = 0', '            break', '    return total'],
    driver: '_ord = sorted(range(len(WEIGHTS)), key=lambda i: -((7 * WEIGHTS[i]) % 10 + 1) / WEIGHTS[i])\nOUT = knapsack(_ord, WEIGHTS, CAP, [])',
    ref: '_best = 0\n_c = CAP\n_items = sorted(((7 * w) % 10 + 1, w) for w in WEIGHTS)\n_items.sort(key=lambda t: -t[0] / t[1])\nfor _v, _w in _items:\n    if _c >= _w:\n        _c -= _w\n        _best += _v * 100\n    else:\n        _best += _v * 100 * _c // _w\n        break\nOUT = _best',
    rows: [{ name: 'order', label: 'order (item indexes, best value per weight first)' }, { name: 'weights' }, { name: 'taken' }],
    explain: { 2: 'total is the value collected (scaled by 100 to stay in whole numbers).', 3: 'Visit items from the best value-to-weight ratio down.', 4: 'Its weight.', 5: 'Its value.', 6: 'Does the whole item fit?', 7: 'Take all of it.', 8: 'Add its full value.', 9: 'Remember what was taken whole.', 10: 'Otherwise only part of it fits...', 11: '...take the fraction cap / w of its value...', 12: '...the bag is now full...', 13: '...and nothing more can be added.', 14: 'The best achievable value x 100.' },
    what: ['In the fractional knapsack you may take part of an item. The greedy rule is optimal: sort by value per unit weight and take the best ratios first, splitting the last item if needed. Every unit of capacity is spent on the best remaining value density.', 'The 0/1 version (whole items only) is not solved by this greedy rule; it needs dynamic programming. Here value = (7 x weight) % 10 + 1, and totals are scaled by 100 to keep integers.'],
    idea: 'Fill the bag with the richest material per kilogram first, even scooping part of a sack.',
    mistakes: ['Sorting by value alone.', 'Using the greedy ratio rule on 0/1 knapsack.'],
    cx: [['Time', 'O(n log n)', 'Sorting.'], ['Space', 'O(n)', '']],
    qs: [['Easy', 'Conceptual', 'What is sorted?', 'Ratio.', 'Value per weight.'], ['Easy', 'Dry run', 'Value 60 weight 10, capacity 5?', 'Half.', '30.'], ['Medium', 'Conceptual', 'Why not for 0/1?', 'No splitting.', 'Taking the best ratio can waste capacity that a different combination would fill.'], ['Medium', 'Interview', 'Prove the greedy choice?', 'Exchange.', 'Swapping a unit of lower density for higher density never lowers the total.']],
  }),
]
void num
