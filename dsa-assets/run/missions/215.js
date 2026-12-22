export default {
  tempt: 'The same number twice does not change the ranking, so skip a number that you have already seen.',
  swap: [['for (int n : nums) {\n', 'Set<Integer> seen = new HashSet<>();\nfor (int n : nums) {\n    if (!seen.add(n)) continue;\n']],
  breaks: [[[2, 2, 1], 2]],
  hint: 'The example has no number twice.',
  why: 'The kth largest counts places in the sorted list, and each copy takes a place. The shortcut skips copies, so the heap keeps a smaller number.',
  legal: (nums, k) => {
    if (!nums.length || nums.length > 10) return 'Use 1 to 10 numbers.';
    if (!nums.every((x) => Number.isInteger(x) && Math.abs(x) <= 999)) return 'Use whole numbers from -999 to 999.';
    return (Number.isInteger(k) && k >= 1 && k <= nums.length) || 'Keep k between 1 and the number of items in nums.';
  },
};
