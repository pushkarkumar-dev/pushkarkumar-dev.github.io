export default {
  tempt: 'Stop as soon as slow has a single digit. If that digit is 1, n is happy. Any other digit means it is not.',
  swap: [
    ['while(fast!=1&&slow!=fast)', 'while(slow>9&&slow!=fast)'],
    ['return fast==1;', 'return slow==1;'],
  ],
  breaks: [[7], [1112]],
  hint: 'You do not need a big number. Try some very small ones.',
  why: 'The loop stops when slow is 7. But 7 goes on to 49, 97, 130, 10 and then 1, so it is happy.',
  legal: (n) => (Number.isInteger(n) && n >= 1 && n <= 99999) || 'n must be a whole number from 1 to 99999.',
};
