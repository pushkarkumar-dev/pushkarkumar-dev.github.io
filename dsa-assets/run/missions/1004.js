export default {
  tempt: 'We can flip k zeros. So count the ones in the window and add k. That is how many ones we get.',
  swap: [['ans=Math.max(ans,right-left+1);', 'ans=Math.max(ans,right-left+1-zeros+k);']],
  breaks: [[[1, 1], 1], [[1, 0], 2]],
  hint: 'You may flip at most k zeros. Do you always need all k flips?',
  why: 'There are fewer than k zeros to flip. The code still adds all k, so the answer is longer than the window.',
  legal: (nums, k) => {
    if (!nums.length || nums.length > 12) return 'Use 1 to 12 numbers.';
    if (!nums.every((x) => x === 0 || x === 1)) return 'nums can only have 0 and 1.';
    return (Number.isInteger(k) && k >= 0 && k <= nums.length) || 'k must be from 0 to the length of nums.';
  },
};
