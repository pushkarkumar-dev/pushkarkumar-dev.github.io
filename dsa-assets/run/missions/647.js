export default {
  tempt: 'Every letter counts as one. After that, only two equal letters side by side can grow into a longer palindrome.',
  swap: [['expand(i,i); expand(i,i+1);', 'count++; expand(i,i+1);']],
  breaks: [['aba']],
  hint: 'Three letters are enough. Think about the middle.',
  why: 'A palindrome can also grow around a single letter. The shortcut grows only from pairs, so it misses longer ones of odd length.',
  legal: (s) => {
    if (!/^[a-z]*$/.test(s)) return 'Use small letters a to z only.';
    return (s.length >= 1 && s.length <= 10) || 'Use 1 to 10 letters.';
  },
};
