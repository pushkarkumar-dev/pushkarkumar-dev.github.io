export default {
  tempt: 'A streak can only start at a number whose next number is in the set too. Skip all the other numbers.',
  swap: [['if (!set.contains(n - 1))', 'if (set.contains(n + 1))']],
  breaks: [[[5]], [[1, 3]]],
  hint: 'What is the shortest streak there can be?',
  why: 'A number with no neighbours is a streak of length 1. The shortcut never counts it, so best stays 0.',
  legal: (nums) => {
    if (nums.length > 10) return 'Use at most 10 numbers.';
    return nums.every((x) => Number.isInteger(x) && Math.abs(x) <= 1000) || 'Use whole numbers from -1000 to 1000.';
  },
};
