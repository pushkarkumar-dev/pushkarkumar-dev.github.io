export default {
  tempt: 'When a coin is bigger than the amount, stop the loop. The coins after it are too big as well.',
  swap: [['for(int c:coins) for(int a=c;a<=amount;a++) dp[a]+=dp[a-c];', 'for(int c:coins){\n    if(c>amount) break;\n    for(int a=c;a<=amount;a++) dp[a]+=dp[a-c];\n}']],
  breaks: [[2, [3, 1]]],
  hint: 'The coins can come in any order.',
  why: 'coins is not always sorted. The loop stops at the first coin that is too big, so a smaller coin after it never adds its ways to dp.',
  legal: (amount, coins) => {
    if (!Number.isInteger(amount) || amount < 0 || amount > 30) return 'The amount must be from 0 to 30.';
    if (coins.length < 1 || coins.length > 8) return 'Use 1 to 8 coins.';
    if (!coins.every((c) => Number.isInteger(c) && c >= 1 && c <= 100)) return 'Every coin must be from 1 to 100.';
    return new Set(coins).size === coins.length || 'Every coin must be different.';
  },
};
