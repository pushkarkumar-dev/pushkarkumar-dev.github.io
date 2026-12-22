export default {
  tempt: 'We are given a node to start from, so skip the null check and copy that node at once.',
  swap: [
    ['    if (node==null) return null;\n', ''],
  ],
  breaks: [[null]],
  hint: 'A graph can have no nodes at all. How would you type that input?',
  why: 'There is no node here, so node.val has nothing to read and the code stops. The right answer for an empty graph is null.',
  legal: (node) => {
    if (node === null) return true;
    const g = node.graph, n = g?.length;
    if (!Array.isArray(g) || !g.every(Array.isArray)) return 'Write the graph as a list of neighbors for each node.';
    if (!n) return 'Write an empty graph as null.';
    if (n > 8) return 'Use at most 8 nodes.';
    if (!g.every((l) => l.every((x) => Number.isInteger(x) && x >= 1 && x <= n))) return `Neighbors must be node numbers from 1 to ${n}.`;
    if (g.some((l, i) => l.includes(i + 1) || new Set(l).size !== l.length)) return 'A node cannot be its own neighbor or have the same neighbor twice.';
    if (g.some((l, i) => l.some((x) => !g[x - 1].includes(i + 1)))) return 'Every link must be in the lists of both nodes.';
    const seen = new Set([1]); for (const x of seen) g[x - 1].forEach((y) => seen.add(y));
    return seen.size === n || 'All nodes must be connected.';
  },
};
