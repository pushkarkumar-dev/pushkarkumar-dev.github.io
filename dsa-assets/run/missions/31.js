export default {
  tempt: 'Walk j back from the end and stop at the first number that is not smaller than nums[i]. Swap those two.',
  swap: [['while (nums[j]<=nums[i]) j--;', 'while (nums[j]<nums[i]) j--;']],
  breaks: [[[1, 5, 1]]],
  hint: 'Not smaller is not the same as bigger.',
  why: 'j stops at a number equal to nums[i]. That swap changes nothing, and turning the tail around then makes the order smaller, not bigger.',
  legal: (nums) => {
    if (!nums.length || nums.length > 10) return 'Use 1 to 10 numbers.';
    return nums.every((x) => Number.isInteger(x) && x >= 0 && x <= 100) || 'Use whole numbers from 0 to 100.';
  },
};
