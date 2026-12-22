export default {
  tempt: 'The numbers go from 1 to n, so no number ever points to index 0. Skip it and start the walk at index 1.',
  swap: [
    ['int slow = nums[0], fast = nums[nums[0]];', 'int slow = nums[1], fast = nums[nums[1]];'],
    ['\nslow = 0;', '\nslow = 1;'],
  ],
  breaks: [[[2, 1, 2]], [[3, 2, 1, 3]]],
  hint: 'Follow the numbers from index 1. Try to come back to index 1.',
  why: 'A number can point back to index 1, so the walk may start inside the ring, and the code then returns 1. Index 0 is safe: no number points to it.',
  legal: (nums) => {
    if (nums.length < 2 || nums.length > 10) return 'Use 2 to 10 numbers.';
    const n = nums.length - 1;
    if (!nums.every((x) => Number.isInteger(x) && x >= 1 && x <= n)) return 'With n + 1 numbers, each one must be from 1 to n.';
    return new Set(nums.filter((x, i) => nums.indexOf(x) !== i)).size === 1 || 'Only one number may appear more than once.';
  },
};
