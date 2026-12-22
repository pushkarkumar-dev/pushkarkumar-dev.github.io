export default {
  tempt: 'OR is the normal way to collect bits, so use it to add the bits of n to twos.',
  swap: [
    ['twos=(twos^n)&~ones;', 'twos=(twos|n)&~ones;'],
  ],
  breaks: [[[1, 1, 1, 3]], [[2, 2, 2, 6]]],
  hint: 'Move the single number in the list, and try some other values for it.',
  why: 'After three times, the bits of a number must be gone. With OR they stay in twos, so ones can no longer take them.',
  legal: (nums) => {
    if (!nums.length || nums.length > 10) return 'Use 1 to 10 numbers.';
    if (!nums.every((x) => Number.isInteger(x) && x >= 0 && x <= 15)) return 'Use whole numbers from 0 to 15.';
    const count = [...new Set(nums)].map((x) => nums.filter((y) => y === x).length);
    return (count.every((k) => k === 1 || k === 3) && count.filter((k) => k === 1).length === 1) || 'One number must be there once, and every other number three times.';
  },
};
