export default {
  tempt: 'The code calls connect only for children that exist, so root is never null. Leave out the first line.',
  swap: [['if (root==null) return root;\n', '']],
  breaks: [[{ tree: [] }]],
  hint: 'The first call does not come from this code. What is the smallest tree?',
  why: 'An empty tree has no root node, so root.left cannot be read. The first line is there for this one call.',
  legal: (root) => {
    if (root === null) return true;
    const t = root.tree;
    if (!Array.isArray(t)) return 'Write the tree like {"tree":[1,2,3]}.';
    if (![0, 1, 3, 7, 15].includes(t.length)) return 'The tree must be perfect: 0, 1, 3, 7 or 15 nodes.';
    return t.every((x) => Number.isInteger(x) && Math.abs(x) <= 100) || 'Use whole numbers from -100 to 100, and no null.';
  },
};
