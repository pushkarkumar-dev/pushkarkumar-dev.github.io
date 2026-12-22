export default {
  tempt: 'After any swap the number at mid is done, so move mid forward after the swap with hi too.',
  swap: [['nums[hi]=t; hi--; }', 'nums[hi]=t; hi--; mid++; }']],
  breaks: [[[1, 2, 0]], [[2, 1, 2]]],
  hint: 'What can the swap with hi bring to mid?',
  why: 'The number that comes from hi was never checked. It can be a 0 or a 2, and mid walks past it.',
  legal: (nums) => {
    if (!nums.length || nums.length > 10) return 'Use 1 to 10 numbers.';
    return nums.every((x) => x === 0 || x === 1 || x === 2) || 'Use only the numbers 0, 1 and 2.';
  },
};
