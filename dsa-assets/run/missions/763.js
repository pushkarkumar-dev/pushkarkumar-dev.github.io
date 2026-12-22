export default {
  tempt: 'Cut after the last copy of a letter, as long as the next letter has not been seen before.',
  swap: [
    ['end=Math.max(end,last[s.charAt(i)-\'a\']);', 'end=last[s.charAt(i)-\'a\'];'],
    ['if (i==end)', 'if (i==end && (i+1==s.length() || s.indexOf(s.charAt(i+1))==i+1))'],
  ],
  breaks: [['abca']],
  hint: 'What if an older letter comes back a little later?',
  why: 'The shortcut looks only at the letter at i and the one after it. It forgets the earlier letters of the part, and one of them comes back later.',
  legal: (s) => /^[a-z]{1,14}$/.test(s) || 'Use 1 to 14 small letters from a to z.',
};
