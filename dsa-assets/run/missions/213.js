export default {
  tempt: 'The first and last house are neighbours, so one of them must stay out. Leave the first one out and rob the others.',
  swap: [
    ['return Math.max(rob(Arrays.copyOfRange(nums,0,nums.length-1)), rob(Arrays.copyOfRange(nums,1,nums.length)));', 'return rob(Arrays.copyOfRange(nums,1,nums.length));'],
  ],
  breaks: [[[3, 1]], [[5, 1, 2]]],
  hint: 'Which house does the shortcut never look at?',
  why: 'The best plan here needs the first house. The shortcut never tries it. The right code also tries the row without the last house.',
  legal: (nums) => {
    if (nums.length < 1 || nums.length > 10) return 'Use 1 to 10 houses.';
    return nums.every((x) => x >= 0 && x <= 100) || 'Each house holds 0 to 100.';
  },
};
