export default {
  tempt: 'After a match, start the next window right behind it. The letters of that match are already used.',
  swap: [['if (formed==need.size()) res.add(left);', 'if (formed==need.size()) { res.add(left); left=right+1; formed=0; window.clear(); continue; }']],
  breaks: [['aba', 'ab']],
  hint: 'Put two matches very close to each other.',
  why: 'Two matches can share letters. left jumps over the whole match, so a match that starts inside it is missed.',
  legal: (s, p) => {
    if (!/^[a-z]+$/.test(s) || !/^[a-z]+$/.test(p)) return 'Use small letters only, from a to z.';
    return (s.length <= 12 && p.length <= 12) || 'Use at most 12 letters in each word.';
  },
};
