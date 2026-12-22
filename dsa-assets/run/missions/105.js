export default {
  tempt: 'When a value comes first in its part of inorder, nothing is on its left. So it is a leaf, and you can stop there.',
  swap: [['    int m = idx.get(node.val);\n', '    int m = idx.get(node.val);\n    if (m == l) return node;\n']],
  breaks: [[[1, 2], [1, 2]]],
  hint: 'If one side of a node is empty, what do you know about the other side?',
  why: 'Being first only means that the left side is empty. The right side can still hold values, and the shortcut skips them.',
  legal: (preorder, inorder) => {
    const whole = (l) => Array.isArray(l) && l.every((x) => Number.isInteger(x) && Math.abs(x) <= 999);
    if (!whole(preorder) || !whole(inorder)) return 'Use small whole numbers in both lists.';
    if (!preorder.length || preorder.length > 10) return 'Use 1 to 10 values.';
    if (new Set(preorder).size !== preorder.length) return 'Use every value only once.';
    if (preorder.length !== inorder.length || preorder.some((x) => !inorder.includes(x))) return 'Both lists must hold the same values.';
    const fits = (pre, ino) => {
      if (!pre.length) return true;
      const m = ino.indexOf(pre[0]);
      return m >= 0 && fits(pre.slice(1, m + 1), ino.slice(0, m)) && fits(pre.slice(m + 1), ino.slice(m + 1));
    };
    return fits(preorder, inorder) || 'Both lists must come from the same tree.';
  },
};
