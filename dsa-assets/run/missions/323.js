export default {
  tempt: 'Every edge joins two groups into one, so take one off the count for each edge.',
  swap: [
    ['if(a!=b){parent[a]=b; count--;}', 'parent[a]=b; count--;'],
  ],
  breaks: [[3, [[0, 1], [1, 2], [0, 2]]]],
  hint: 'Can an edge connect nothing new?',
  why: 'When both ends are already in the same group, nothing is joined. The count must stay, but the shortcut lowers it.',
  legal: (n, edges) => {
    if (!Number.isInteger(n) || n < 1 || n > 8) return 'Use 1 to 8 nodes.';
    if (edges.length > 12) return 'Use at most 12 edges.';
    if (!edges.every((e) => Array.isArray(e) && e.length === 2)) return 'Every edge is a pair of two nodes.';
    if (!edges.flat().every((x) => Number.isInteger(x) && x >= 0 && x < n)) return `Nodes go from 0 to ${n - 1}.`;
    if (edges.some(([a, b]) => a === b)) return 'An edge must join two different nodes.';
    return new Set(edges.map(([a, b]) => Math.min(a, b) + ',' + Math.max(a, b))).size === edges.length || 'Use every edge only once.';
  },
};
