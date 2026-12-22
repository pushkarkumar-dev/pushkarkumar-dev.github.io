export default {
  tempt: 'Fill dp from small sums to large ones, as in most tables. The direction of the loop should not matter.',
  swap: [['for(int j=target;j>=n;j--)', 'for(int j=n;j<=target;j++)']],
  breaks: [[[1, 3]], [[1, 5]]],
  hint: 'Two numbers are enough. Make one of them small.',
  why: 'Going up, dp[j-n] may already use n in this same pass. So the same number can be added more than once.',
  legal: (nums) => {
    if (nums.length < 1 || nums.length > 10) return 'Use 1 to 10 numbers.';
    return nums.every((x) => x >= 1 && x <= 50) || 'Keep the numbers from 1 to 50.';
  },
};
