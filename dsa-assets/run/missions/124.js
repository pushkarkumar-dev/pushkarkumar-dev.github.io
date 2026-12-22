export default {
  tempt: 'A path may use both sides of a node, so return node.val + left + right to the parent too.',
  swap: [['return node.val+Math.max(left,right);', 'return node.val+left+right;']],
  breaks: [[[1, 2, null, 3, 4]]],
  hint: 'Draw the path as one line. What if the best node to turn at is not the root?',
  why: 'A node that returns both sides gives its parent a path with a fork. When the parent adds itself, the sum is not one line any more.',
  legal: (root) => {
    if (!root.length || root[0] === null) return 'The tree needs at least one node.';
    if (root.length > 15) return 'Use 15 entries or fewer.';
    if (!root.every((x) => x === null || (Number.isInteger(x) && Math.abs(x) <= 100))) return 'Use whole numbers from -100 to 100, or null.';
    let open = 1;
    for (const x of root) {
      if (open === 0) return 'Every number needs a parent above it.';
      open += x === null ? -1 : 1;
    }
    return true;
  },
};
