export default {
  tempt: 'n fits in 32 bits, and the answer has the same digits. So the check at the end is not needed.',
  swap: [['return (res>Integer.MAX_VALUE||res<Integer.MIN_VALUE) ? 0 : (int)res;', 'return (int)res;']],
  breaks: [[1000000003]],
  hint: 'Try a long number, and think about its last digit.',
  why: 'The last digit becomes the first one, so res can be too large for an int. The cast cuts bits off and a wrong number comes out. It should be 0.',
  legal: (n) => (Number.isInteger(n) && n === (n | 0)) || 'n must fit in 32 bits: from -2147483648 to 2147483647.',
};
