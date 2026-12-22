export default {
  tempt: 'From 4 on, every number is 4 plus a smaller one. So take the count of i - 4 and add one.',
  swap: [['dp[i]=dp[i>>1]+(i&1);', 'dp[i]=i<4 ? dp[i>>1]+(i&1) : dp[i-4]+1;']],
  breaks: [[8]],
  hint: 'Count a little further than the example does.',
  why: 'This is right up to 7. For 8, i - 4 is 4, so the shortcut counts 4 twice. But 4 + 4 is 8, and that is one single bit.',
  legal: (n) => (n >= 0 && n <= 20) || 'Use a number from 0 to 20.',
};
