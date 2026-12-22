export default {
  tempt: 'Count from 0 up to the largest number in nums. The missing number must be somewhere below it.',
  swap: [['int res=0;', 'int res=0, max=Arrays.stream(nums).max().getAsInt();'], ['i<=nums.length', 'i<=max']],
  breaks: [[[0, 1]]],
  hint: 'Which places in the range can the missing number have?',
  why: 'When n itself is missing, the largest number left is n - 1. The loop never reaches n, everything cancels out, and res is 0.',
  legal: (nums) => {
    if (!nums.length || nums.length > 10) return 'Use 1 to 10 numbers.';
    if (nums.some((x) => x < 0 || x > nums.length)) return 'Use only numbers from 0 to n, where n is how many numbers there are.';
    return new Set(nums).size === nums.length || 'Use every number only once.';
  },
};
