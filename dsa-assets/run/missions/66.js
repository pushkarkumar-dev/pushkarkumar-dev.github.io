export default {
  tempt: 'Go from the right. Turn each 9 into 0 and add one to the first digit that is not 9. Then return digits.',
  swap: [['int[] res=new int[digits.length+1]; res[0]=1;\nreturn res;', 'return digits;']],
  breaks: [[[9]], [[9, 9]]],
  hint: 'What if the loop never finds a digit it can add one to?',
  why: 'Every digit was 9 and became 0. The 1 that is carried needs a new place in front, and digits has no room for it.',
  legal: (digits) => {
    if (!digits.length) return 'digits needs at least one digit.';
    if (digits.length > 10) return 'Use at most 10 digits.';
    if (!digits.every((d) => Number.isInteger(d) && d >= 0 && d <= 9)) return 'Each item must be one digit, from 0 to 9.';
    return digits.length === 1 || digits[0] !== 0 || 'The first digit must not be 0.';
  },
};
