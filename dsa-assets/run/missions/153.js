export default {
  tempt: 'Compare the middle with the first number. If it is not smaller, the minimum must be to the right of it.',
  swap: [['nums[m] > nums[r]', 'nums[m] >= nums[0]']],
  breaks: [[[1, 2, 3]]],
  hint: 'How little can a sorted array be rotated?',
  why: 'Without a rotation, every number is at least nums[0]. So l always moves right and ends on the largest number.',
  legal: (nums) => {
    if (!nums.length || nums.length > 10) return 'Use 1 to 10 numbers.';
    if (new Set(nums).size < nums.length) return 'Use every number only once.';
    return nums.filter((x, i) => x > nums[(i + 1) % nums.length]).length <= 1 || 'Keep nums sorted, or sorted and then rotated.';
  },
};
