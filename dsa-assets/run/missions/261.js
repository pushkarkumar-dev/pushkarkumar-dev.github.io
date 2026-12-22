export default {
  tempt: 'If no edge closes a circle, the graph is a tree. There is no need to count the edges.',
  swap: [
    ['// Valid Tree: n-1 edges, no cycle, single component\nif (edges.length != n-1) return false;\n', '// Valid Tree: no cycle\n'],
  ],
  breaks: [[3, [[0, 1]]]],
  hint: 'Does every node have to be part of an edge?',
  why: 'There is no circle, but the graph is in more than one piece. A tree must join all n nodes, and that takes n - 1 edges.',
  legal: (n, edges) => {
    if (!Number.isInteger(n) || n < 1 || n > 8) return 'Use 1 to 8 nodes.';
    if (edges.length > 12) return 'Use at most 12 edges.';
    if (!edges.every((e) => Array.isArray(e) && e.length === 2)) return 'Every edge is a pair of two nodes.';
    if (!edges.flat().every((x) => Number.isInteger(x) && x >= 0 && x < n)) return `Nodes go from 0 to ${n - 1}.`;
    if (edges.some(([a, b]) => a === b)) return 'An edge must join two different nodes.';
    return new Set(edges.map(([a, b]) => Math.min(a, b) + ',' + Math.max(a, b))).size === edges.length || 'Use every edge only once.';
  },
};
