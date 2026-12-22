export default {
  tempt: 'Three open brackets at the same time are enough. Open a new one only when fewer than three are waiting to be closed.',
  swap: [['if (open < n)', 'if (open < n && open - close < 3)']],
  breaks: [[4]],
  hint: 'How deep can the brackets go when there are more pairs?',
  why: 'With four pairs, (((()))) has four brackets open at the same time. The shortcut never opens the fourth. Only n can set the limit.',
  legal: (n) => (Number.isInteger(n) && n >= 1 && n <= 5) || 'Use a whole number of pairs from 1 to 5.',
};
