export default {
  tempt: 'Each cell of dp looks back at all the numbers before it, so the last cell must hold the longest length. Return that one.',
  swap: [['return res;', 'return dp[nums.length-1];']],
  breaks: [[[1, 2, 0]]],
  hint: 'Look at the last number. Does the best answer have to use it?',
  why: 'dp[i] is the longest one that ends at i. The best one can end earlier, and then the last cell misses it.',
  legal: (nums) => {
    if (nums.length < 1 || nums.length > 10) return 'Use 1 to 10 numbers.';
    return nums.every((x) => x >= -100 && x <= 100) || 'Keep the numbers from -100 to 100.';
  },
};
