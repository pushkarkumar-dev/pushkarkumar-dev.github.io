export default {
  tempt: 'p is on the left and q is on the right. So go left when q is smaller than root, and go right when p is bigger.',
  swap: [
    ['if (p.val < root.val && q.val < root.val) root = root.left;', 'if (q.val < root.val) root = root.left;'],
    ['if (p.val > root.val && q.val > root.val) root = root.right;', 'if (p.val > root.val) root = root.right;'],
  ],
  breaks: [[[2, 1, 3], { find: 3 }, { find: 1 }]],
  hint: 'Look at how p and q are given, not at the tree.',
  why: 'When p is bigger than q, there is always a reason to move on. The loop walks past the node where they split and falls off the tree.',
  legal: (root, p, q) => {
    if (!Array.isArray(root) || !root.length || root[0] === null) return 'The tree needs at least two nodes.';
    if (root.length > 15) return 'Keep the tree small, at most 15 places.';
    const open = [[-Infinity, Infinity]];
    for (const x of root) {
      const at = open.shift();
      if (x === null) continue;
      if (!Number.isInteger(x) || Math.abs(x) > 999) return 'Use small whole numbers, or null for an empty place.';
      if (!at) return 'Every value needs a parent above it.';
      if (x <= at[0] || x >= at[1]) return 'Keep it a search tree: smaller values on the left, bigger values on the right.';
      open.push([at[0], x], [x, at[1]]);
    }
    if (!root.includes(p?.find) || !root.includes(q?.find)) return 'p and q must both be in the tree.';
    return p.find !== q.find || 'p and q must be two different nodes.';
  },
};
