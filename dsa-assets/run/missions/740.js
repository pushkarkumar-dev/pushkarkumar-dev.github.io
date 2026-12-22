export default {
  tempt: 'Compare the sum of each value with the sum of the value below it. If it is larger, take it. If not, keep what we had.',
  swap: [['dp[i]=Math.max(dp[i-1],dp[i-2]+sum[i]);', 'dp[i]=sum[i]>sum[i-1] ? dp[i-2]+sum[i] : dp[i-1];']],
  breaks: [[[2, 2, 3, 3, 4]]],
  hint: 'Can two values together beat the one between them?',
  why: 'The shortcut skips a value when the one below it has a larger sum. But its sum plus dp[i-2] can still beat dp[i-1].',
  legal: (nums) => {
    if (nums.length < 1 || nums.length > 10) return 'Use 1 to 10 numbers.';
    return nums.every((x) => x >= 1 && x <= 8) || 'Keep the numbers from 1 to 8.';
  },
};
