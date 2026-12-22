export default {
  tempt: 'When the two letters differ, one of them has to go. Always skip the letter of word2 and move on.',
  swap: [['Math.max(dp[i-1][j],dp[i][j-1])', 'dp[i][j-1]']],
  breaks: [['ab', 'a']],
  hint: 'Let word1 have an extra letter at its end.',
  why: 'Sometimes the extra letter is in word1. Then dp[i-1][j] holds the better result, and without it the letters that match are lost.',
  legal: (word1, word2) => {
    if (![word1, word2].every((w) => /^[a-z]+$/.test(w))) return 'Use one or more letters from a to z in each word.';
    return (word1.length <= 8 && word2.length <= 8) || 'Use at most 8 letters in each word.';
  },
};
