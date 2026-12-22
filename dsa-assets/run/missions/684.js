export default {
  tempt: 'To join two groups, point the first node of the edge at b. That puts it in the other group.',
  swap: [
    ['parent[a]=b;', 'parent[e[0]]=b;'],
  ],
  breaks: [[[[1, 2], [1, 3], [2, 3]]]],
  hint: 'Let the same node come first in more than one edge.',
  why: 'The node moves alone, and the rest of its group stays behind. The groups are still split, so the circle is never seen.',
  legal: (edges) => {
    const n = edges.length;
    if (n < 3 || n > 8) return 'Use 3 to 8 edges.';
    if (!edges.every((e) => Array.isArray(e) && e.length === 2)) return 'Every edge is a pair of two nodes.';
    if (!edges.flat().every((x) => Number.isInteger(x) && x >= 1 && x <= n)) return `With ${n} edges, the nodes go from 1 to ${n}.`;
    if (edges.some(([a, b]) => a === b)) return 'An edge must join two different nodes.';
    if (new Set(edges.map(([a, b]) => Math.min(a, b) + ',' + Math.max(a, b))).size !== n) return 'Use every edge only once.';
    const seen = new Set([1]); for (const x of seen) edges.forEach(([a, b]) => { if (a === x) seen.add(b); if (b === x) seen.add(a); });
    return seen.size === n || `All nodes from 1 to ${n} must be connected.`;
  },
};
