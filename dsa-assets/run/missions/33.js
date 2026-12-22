export default {
  tempt: 'The left half is sorted when nums[l] is smaller than nums[m]. A plain < says exactly that.',
  swap: [['nums[l] <= nums[m]', 'nums[l] < nums[m]']],
  breaks: [[[3, 1], 1]],
  hint: 'Try a very short array, and think about where m lands.',
  why: 'With two numbers left, l and m are the same place, so < is false. The code takes the left half for unsorted and throws the right side away.',
  legal: (nums, target) => {
    if (!nums.length || nums.length > 10) return 'Use 1 to 10 numbers.';
    if (new Set(nums).size < nums.length) return 'Use every number only once.';
    return nums.filter((x, i) => x > nums[(i + 1) % nums.length]).length <= 1 || 'Keep nums sorted, or sorted and then rotated.';
  },
};
