export default {
  tempt: '3 numbers have 6 orders, and 6 is 3 times 2. So for n numbers, stop as soon as res holds n times (n - 1) lists.',
  swap: [['void bt(List<Integer> curr) {\n', 'void bt(List<Integer> curr) {\n    if (res.size()==nums.length*(nums.length-1)) return;\n']],
  breaks: [[[5]], [[1, 2, 3, 4]]],
  hint: 'Change how many numbers there are, not the numbers.',
  why: 'The real count is n!, which is 1 for one number and 24 for four. n times (n - 1) gives 0 and 12, so the search stops too early.',
  legal: (nums) => {
    if (!nums.length || nums.length > 5) return 'Use 1 to 5 numbers.';
    if (!nums.every((x) => Number.isInteger(x))) return 'Use whole numbers.';
    return new Set(nums).size === nums.length || 'All numbers in nums must be different.';
  },
};
