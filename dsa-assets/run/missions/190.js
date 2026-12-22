export default {
  tempt: 'The first bit only says if n is negative. Turn the other 31 bits around and put a 0 at the end.',
  swap: [['i<32', 'i<31'], ['return res;', 'return res<<1;']],
  breaks: [[-1]],
  hint: 'Which numbers use all 32 places?',
  why: 'A negative n has a 1 in the first place. It has to move to the last place, but the shortcut always puts a 0 there.',
  legal: (n) => (Number.isInteger(n) && n === (n | 0)) || 'n must fit in 32 bits: from -2147483648 to 2147483647.',
};
