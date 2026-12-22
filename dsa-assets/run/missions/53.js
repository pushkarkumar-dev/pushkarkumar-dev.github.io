export default {
  tempt: 'Start both sums at 0, as we do for any sum, and let the loop begin at the first number.',
  swap: [['int maxSum=nums[0], cur=nums[0];\nfor(int i=1;', 'int maxSum=0, cur=0;\nfor(int i=0;']],
  breaks: [[[-1]], [[-3, -2]]],
  hint: 'What is the smallest answer the shortcut can ever give?',
  why: 'Every sum here is below 0, so nothing beats the 0 that maxSum starts with. But at least one number must be taken.',
  legal: (nums) => {
    if (nums.length < 1 || nums.length > 10) return 'Use 1 to 10 numbers.';
    return nums.every((x) => x >= -100 && x <= 100) || 'Keep the numbers from -100 to 100.';
  },
};
