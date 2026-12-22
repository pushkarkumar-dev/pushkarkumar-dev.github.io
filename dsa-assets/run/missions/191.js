export default {
  tempt: 'Go on while n > 0. When n is down to 0, there are no ones left to count.',
  swap: [['n!=0', 'n>0']],
  breaks: [[-1]],
  hint: 'Which numbers have a 1 in the very first of the 32 bits?',
  why: 'A negative number has a 1 in its first bit. It is below 0, so n > 0 is false at once and nothing is counted.',
  legal: (n) => (Number.isInteger(n) && n === (n | 0)) || 'n must fit in 32 bits: from -2147483648 to 2147483647.',
};
