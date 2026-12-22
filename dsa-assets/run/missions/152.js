export default {
  tempt: 'Whole numbers only make a product bigger in size, so keep multiplying. No need to start again from the current number.',
  swap: [
    ['newMax=Math.max(a,Math.max(maxP*a,minP*a))', 'newMax=Math.max(maxP*a,minP*a)'],
    ['newMin=Math.min(a,Math.min(maxP*a,minP*a))', 'newMin=Math.min(maxP*a,minP*a)'],
  ],
  breaks: [[[0, 2]], [[-1, 3]]],
  hint: 'Which first number would you want to leave behind?',
  why: 'A 0 or one minus sign too many spoils the product so far. The shortcut must carry it along, because it can never start again at a.',
  legal: (nums) => {
    if (nums.length < 1 || nums.length > 8) return 'Use 1 to 8 numbers.';
    return nums.every((x) => x >= -10 && x <= 10) || 'Keep the numbers from -10 to 10.';
  },
};
