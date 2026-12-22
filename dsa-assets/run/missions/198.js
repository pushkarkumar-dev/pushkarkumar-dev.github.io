export default {
  tempt: 'Two houses in a row are not allowed, so rob every second house. Add up both ways to do that and keep the larger sum.',
  swap: [
    ['int cur=Math.max(prev1,prev2+n);', 'int cur=prev2+n;'],
    ['return prev1;', 'return Math.max(prev1,prev2);'],
  ],
  breaks: [[[2, 1, 1, 2]]],
  hint: 'Where are the rich houses in the row? Four houses are enough.',
  why: 'Sometimes it pays to skip two houses in a row. Without prev1 in the max, the shortcut always skips exactly one.',
  legal: (nums) => {
    if (nums.length < 1 || nums.length > 10) return 'Use 1 to 10 houses.';
    return nums.every((x) => x >= 0 && x <= 100) || 'Each house holds 0 to 100.';
  },
};
