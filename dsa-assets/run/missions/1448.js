export default {
  tempt: 'Keep one biggest value for the whole walk and update it at every node. A node is good when it is at least that big.',
  swap: [
    ['int dfs(TreeNode node, int cnt) {', 'int[] top = {Integer.MIN_VALUE};\nint dfs(TreeNode node, int cnt) {'],
    ['node.val >= cnt', 'node.val >= top[0]'],
    ['int newMax = Math.max(cnt, node.val);', 'top[0] = Math.max(top[0], node.val);\n    int newMax = top[0];'],
  ],
  breaks: [[[1, 3, 2]]],
  hint: 'What does the left side leave behind for the right side?',
  why: 'Only the nodes on the path from the root count. The shortcut carries the biggest value of one branch over to the next branch, where it does not belong.',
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
