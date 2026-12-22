export default {
  tempt: 'Update reach first. If it is not past i after that, we are stuck here, so return false.',
  swap: [
    ['    if(i>reach) return false;\n    reach=Math.max(reach,i+nums[i]);\n', '    reach=Math.max(reach,i+nums[i]);\n    if(reach<=i) return false;\n'],
  ],
  breaks: [[[1, 0]], [[2, 0, 0]]],
  hint: 'Do we still need to jump when we are at the last index?',
  why: 'At the last index we have already arrived, so a 0 there is fine. The shortcut still asks for a step past the end.',
  legal: (nums) => {
    if (!nums.length || nums.length > 10) return 'Use 1 to 10 numbers.';
    return nums.every((x) => Number.isInteger(x) && x >= 0 && x <= 20) || 'Use whole numbers from 0 to 20.';
  },
};
