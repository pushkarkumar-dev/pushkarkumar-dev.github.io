export default {
  tempt: 'Equal numbers are already skipped for i, so after a match move l and r one step each and go on.',
  swap: [[' while (l<r && nums[l]==nums[l-1]) l++; while (l<r && nums[r]==nums[r+1]) r--;', '']],
  breaks: [[[-2, 0, 0, 2, 2]], [[-4, 2, 2, 2, 2]]],
  hint: 'Give l and r a second chance to find the same triplet.',
  why: 'After the match, l and r land on equal numbers again. The sum is 0 once more, so the same triplet is added twice.',
  legal: (nums) => {
    if (nums.length < 3 || nums.length > 10) return 'Use 3 to 10 numbers.';
    return nums.every((x) => Number.isInteger(x) && Math.abs(x) <= 100) || 'Use whole numbers from -100 to 100.';
  },
};
