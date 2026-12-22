export default {
  tempt: 'Every sum in the map was really seen in this tree, so leave it there. No need to take it out after the two dfs calls.',
  swap: [['\n    prefix.merge(cur,-1,Integer::sum);', '']],
  breaks: [[[5, 1, 3], 2]],
  hint: 'Paths only go down. Compare a node on the left with a node on the right.',
  why: 'The sum from the left branch is still in the map when the right branch runs, so the code counts a path that jumps from one branch to the other.',
  legal: (root, targetSum) => {
    if (root.length > 15) return 'Use 15 entries or fewer.';
    if (!root.every((x) => x === null || (Number.isInteger(x) && Math.abs(x) <= 100))) return 'Use whole numbers from -100 to 100, or null.';
    if (!Number.isInteger(targetSum) || Math.abs(targetSum) > 1000) return 'targetSum must be a whole number from -1000 to 1000.';
    let open = 1;
    for (const x of root) {
      if (open === 0) return 'Every number needs a parent above it.';
      open += x === null ? -1 : 1;
    }
    return true;
  },
};
