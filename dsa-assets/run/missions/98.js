export default {
  tempt: 'Compare every node with its parent. If each left child is smaller and each right child is bigger, the tree is valid.',
  swap: [['valid(node.left, min, node.val) && valid(node.right, node.val, max)', 'valid(node.left, Long.MIN_VALUE, node.val) && valid(node.right, node.val, Long.MAX_VALUE)']],
  breaks: [[[2, 1, null, null, 3]], [[5, 3, 8, null, 6]]],
  hint: 'Look at a grandchild, and compare it with the top of the tree.',
  why: 'A node must fit with every node above it, not only with its parent. The shortcut forgets the older limits when it goes one level down.',
  legal: (root) => {
    if (!Array.isArray(root) || !root.length || root[0] === null) return 'The tree needs at least one node.';
    if (root.length > 15) return 'Keep the tree small, at most 15 places.';
    let places = 1;
    for (const x of root) {
      if (x === null) { places--; continue; }
      if (!Number.isInteger(x) || Math.abs(x) > 999) return 'Use small whole numbers, or null for an empty place.';
      if (places < 1) return 'Every value needs a parent above it.';
      places++;
    }
    return true;
  },
};
