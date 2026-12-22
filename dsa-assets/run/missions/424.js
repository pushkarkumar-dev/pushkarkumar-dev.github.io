export default {
  tempt: 'Count how often the letter that came in is in the window. Keep that letter and replace all the others.',
  swap: [['maxFreq = Math.max(maxFreq, ++count[s.charAt(right) - \'A\']);', 'maxFreq = ++count[s.charAt(right) - \'A\'];']],
  breaks: [['AAB', 1]],
  hint: 'Which letter do you want to replace: the common one or the rare one?',
  why: 'The letter that came in last is not always the one to keep. It is better to keep the most common letter in the window.',
  legal: (s, k) => {
    if (!/^[A-Z]+$/.test(s)) return 'Use capital letters only, from A to Z.';
    if (s.length > 12) return 'Use at most 12 letters.';
    return (Number.isInteger(k) && k >= 0 && k <= s.length) || 'k must be from 0 to the length of s.';
  },
};
