export default {
  tempt: 'No answer needs more than amount coins, so fill dp with amount. If it is still amount at the end, nothing was found.',
  swap: [
    ['Arrays.fill(dp,amount+1);', 'Arrays.fill(dp,amount);'],
    ['dp[amount]>amount ?', 'dp[amount]>=amount ?'],
  ],
  breaks: [[[1], 2], [[1, 5], 3]],
  hint: 'What is the largest number of coins a real answer can need?',
  why: 'Here the real answer is exactly amount coins. The shortcut uses that same number for "not found", so it returns -1.',
  legal: (coins, amount) => {
    if (coins.length < 1 || coins.length > 6) return 'Use 1 to 6 coins.';
    if (!coins.every((c) => c >= 1 && c <= 50)) return 'Each coin is worth 1 to 50.';
    return (amount >= 0 && amount <= 50) || 'Keep the amount from 0 to 50.';
  },
};
