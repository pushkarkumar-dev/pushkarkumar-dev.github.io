export default {
  tempt: 'The smallest value is at the far left. From there, walk back up through the parents and stop at number k.',
  swap: [['    inorder(node.right);\n', '']],
  breaks: [[[3, 1, null, null, 2], 2]],
  hint: 'Where are the values that belong between a node and its parent?',
  why: 'The right side of a node comes next in order, before the parents above it. The shortcut never goes there, so those values are not counted.',
  legal: (root, k) => {
    if (!Array.isArray(root) || !root.length || root[0] === null) return 'The tree needs at least one node.';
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
    return (Number.isInteger(k) && k >= 1 && k <= root.filter((x) => x !== null).length) || 'k must be at least 1, and at most the number of nodes.';
  },
};
