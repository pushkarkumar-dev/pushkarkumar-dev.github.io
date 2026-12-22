export default {
  tempt: 'When a different number comes, the run of the candidate is over. Set count back to 0 and start again.',
  swap: [['count+=(n==candidate) ? 1 : -1;', 'count=(n==candidate) ? count+1 : 0;']],
  breaks: [[[1, 1, 1, 2, 3]]],
  hint: 'Give the majority a big lead, then end with other numbers.',
  why: 'One different number should cancel only one vote. Here it wipes out the whole lead, so a later number can become the candidate.',
  legal: (nums) => {
    if (!nums.length || nums.length > 10) return 'Use 1 to 10 numbers.';
    if (!nums.every((x) => Number.isInteger(x))) return 'Use whole numbers.';
    return nums.some((x) => nums.filter((y) => y === x).length > nums.length / 2) || 'One number must fill more than half of nums.';
  },
};
