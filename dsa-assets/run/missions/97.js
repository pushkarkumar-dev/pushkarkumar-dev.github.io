export default {
  tempt: 'If the letter of s3 fits s1, take it from s1. Only look at s2 when it does not fit s1.',
  swap: [
    ['if(i>0) dp[i][j]|=dp[i-1][j]&&s1.charAt(i-1)==s3.charAt(i+j-1);', 'if(i>0&&s1.charAt(i-1)==s3.charAt(i+j-1)) dp[i][j]|=dp[i-1][j];'],
    ['    if(j>0) dp[i][j]|=', '    else if(j>0) dp[i][j]|='],
  ],
  breaks: [['b', 'ab', 'bab']],
  hint: 'Let s1 and s2 end with the same letter.',
  why: 'When the letter fits both words, both choices must be tried. Taking it from s1 can be a dead end while taking it from s2 works.',
  legal: (s1, s2, s3) => {
    if (![s1, s2, s3].every((s) => /^[a-z]*$/.test(s))) return 'Use only the letters a to z.';
    return (s1.length <= 6 && s2.length <= 6 && s3.length <= 12) || 'Use at most 6 letters in s1 and s2, and 12 in s3.';
  },
};
