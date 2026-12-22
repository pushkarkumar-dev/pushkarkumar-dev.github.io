export default {
  tempt: 'Read from the left. As soon as the letters form a word, cut there and start the next word. No need to try other cuts.',
  swap: [
    ['for(int i=1;i<=s.length();i++) for(int j=0;j<i;j++)', 'int last=0;\nfor(int i=1;i<=s.length();i++)'],
    ['if(dp[j]&&set.contains(s.substring(j,i))){ dp[i]=true; break; }', 'if(set.contains(s.substring(last,i))){ dp[i]=true; last=i; }'],
  ],
  breaks: [['ab', ['a', 'ab']], ['cats', ['cat', 'cats']]],
  hint: 'What if one word is the start of a longer word?',
  why: 'The shortcut cuts at the first word it finds and never goes back. The letters left over do not fit, but a later cut would work.',
  legal: (s, wordDict) => {
    if (s.length < 1 || s.length > 12) return 'Use 1 to 12 letters for s.';
    if (wordDict.length < 1 || wordDict.length > 6) return 'Use 1 to 6 words.';
    return [s, ...wordDict].every((w) => /^[a-z]+$/.test(w)) || 'Use small letters a to z only.';
  },
};
