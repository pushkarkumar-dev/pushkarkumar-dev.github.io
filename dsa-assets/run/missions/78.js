export default {
  tempt: 'To never build the same subset twice, only add a number that is bigger than the last one in curr.',
  swap: [['        curr.add(nums[j]);', '        if (!curr.isEmpty() && nums[j] < curr.get(curr.size()-1)) continue;\n        curr.add(nums[j]);']],
  breaks: [[[2, 1]]],
  hint: 'The example is sorted. Does the problem promise that?',
  why: 'A smaller number that comes later is skipped, so a subset with both numbers is never built. Moving forward by index already stops repeats.',
  legal: (nums) => {
    if (!nums.length || nums.length > 6) return 'Use 1 to 6 numbers.';
    if (!nums.every((x) => Number.isInteger(x))) return 'Use whole numbers.';
    return new Set(nums).size === nums.length || 'All numbers in nums must be different.';
  },
};
