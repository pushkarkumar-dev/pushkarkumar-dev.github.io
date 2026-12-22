export default {
  tempt: 'After n steps every number has moved all the way around, so more steps add nothing. Cut k down to n.',
  swap: [['k%=n;', 'k=Math.min(k,n);']],
  breaks: [[[1, 2, 3], 4]],
  hint: 'What does the array look like one step after a full round?',
  why: 'A full round brings the array back to the start, and the steps after it still count. k % n keeps those steps, the cut throws them away.',
  legal: (nums, k) => {
    if (!nums.length || nums.length > 10) return 'Use 1 to 10 numbers.';
    if (!nums.every((x) => Number.isInteger(x) && Math.abs(x) <= 100)) return 'Use whole numbers from -100 to 100.';
    return (Number.isInteger(k) && k >= 0 && k <= 100) || 'k must be a whole number from 0 to 100.';
  },
};
