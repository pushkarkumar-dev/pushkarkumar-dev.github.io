export default {
  tempt: 'The numbers are sorted, so stop the loop at the first copy. Use break in place of continue.',
  swap: [['nums[j]==nums[j-1]) continue;', 'nums[j]==nums[j-1]) break;']],
  breaks: [[[1, 1, 2]]],
  hint: 'What comes after the copies in the sorted list?',
  why: 'break also throws away the bigger numbers after the copy, so subsets that start with them are lost. continue skips only the copy.',
  legal: (nums) => {
    if (!nums.length || nums.length > 6) return 'Use 1 to 6 numbers.';
    return nums.every((x) => Number.isInteger(x)) || 'Use whole numbers.';
  },
};
