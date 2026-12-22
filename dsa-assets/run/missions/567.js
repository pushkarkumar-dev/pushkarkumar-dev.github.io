export default {
  tempt: 'Compare the two counts at the start of each round. After that, move the window one letter to the right.',
  swap: [
    ['    if (Arrays.equals(need, window)) return true;\n', ''],
    ['    window[s2.charAt(right) - \'a\']++;\n', '    if (Arrays.equals(need, window)) return true;\n    window[s2.charAt(right) - \'a\']++;\n'],
  ],
  breaks: [['ab', 'ba'], ['ab', 'cab']],
  hint: 'The place of the match in s2 matters.',
  why: 'After the last letter of s2 is added, the loop ends. The last window is never compared with need.',
  legal: (s1, s2) => {
    if (!/^[a-z]+$/.test(s1) || !/^[a-z]+$/.test(s2)) return 'Use small letters only, from a to z.';
    return (s1.length <= 12 && s2.length <= 12) || 'Use at most 12 letters in each word.';
  },
};
