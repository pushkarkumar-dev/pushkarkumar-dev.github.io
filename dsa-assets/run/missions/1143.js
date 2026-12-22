export default {
  tempt: 'When the letters differ, skip the letter of text1 and take the count from the row above. One way to skip is enough.',
  swap: [['else dp[i][j]=Math.max(dp[i-1][j],dp[i][j-1]);', 'else dp[i][j]=dp[i-1][j];']],
  breaks: [['a', 'ab']],
  hint: 'Which of the two texts has the extra letters?',
  why: 'text2 can have extra letters too. The shortcut only skips letters of text1, so an extra letter in text2 loses the count.',
  legal: (text1, text2) => {
    if (![text1, text2].every((t) => /^[a-z]*$/.test(t))) return 'Use small letters a to z only.';
    return [text1, text2].every((t) => t.length >= 1 && t.length <= 10) || 'Use 1 to 10 letters in each text.';
  },
};
