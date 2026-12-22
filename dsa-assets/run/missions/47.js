export default {
  tempt: 'The check already compares each number with the one before it, so copies are caught. Leave out the sort.',
  swap: [['Arrays.sort(nums);\n', '']],
  breaks: [[[1, 2, 1]]],
  hint: 'The check only looks at the number right before.',
  why: 'The two equal numbers are not next to each other, so the check never sees them as copies. The same order is built twice.',
  legal: (nums) => {
    if (!nums.length || nums.length > 5) return 'Use 1 to 5 numbers.';
    return nums.every((x) => Number.isInteger(x)) || 'Use whole numbers.';
  },
};
