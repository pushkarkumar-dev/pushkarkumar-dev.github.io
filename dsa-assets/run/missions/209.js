export default {
  tempt: 'Start res at nums.length. No window can be longer than the whole array, so this is a safe start.',
  swap: [['res=Integer.MAX_VALUE;', 'res=nums.length;']],
  breaks: [[5, [1, 2]]],
  hint: 'What should the answer be when no window is good enough?',
  why: 'No window reaches the target, so res never changes. It still says nums.length, as if the whole array were an answer.',
  legal: (target, nums) => {
    if (!nums.length || nums.length > 10) return 'Use 1 to 10 numbers.';
    if (!nums.every((x) => Number.isInteger(x) && x >= 1 && x <= 99)) return 'Use whole numbers from 1 to 99 in nums.';
    return (Number.isInteger(target) && target >= 1 && target <= 999) || 'target must be from 1 to 999.';
  },
};
