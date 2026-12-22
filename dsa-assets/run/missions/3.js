export default {
  tempt: 'When a letter was seen before, move left to one place after the last time we saw it. No other check is needed.',
  swap: [['if (seen.containsKey(c) && seen.get(c) >= left)', 'if (seen.containsKey(c))']],
  breaks: [['abba']],
  hint: 'Make left jump for one letter first, and then for a different letter.',
  why: 'The letter was last seen before the window starts. So left moves backwards, and letters that repeat are in the window again.',
  legal: (s) => (s.length >= 1 && s.length <= 12) || 'Use 1 to 12 characters.',
};
