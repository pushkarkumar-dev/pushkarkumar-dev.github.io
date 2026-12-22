export default {
  tempt: 'Walk along the array. Each time you can reach farther than before, that is one more jump.',
  swap: [['if(i==curEnd)', 'if(farthest>curEnd)']],
  breaks: [[[2, 2, 1]], [[2, 3, 1]]],
  hint: 'Can a place on the way reach farther when you do not need it?',
  why: 'A jump is used up only when i gets to curEnd. The shortcut counts again each time farthest grows, even inside the same jump.',
  legal: (nums) => {
    if (!nums.length || nums.length > 10) return 'Use 1 to 10 numbers.';
    if (!nums.every((x) => Number.isInteger(x) && x >= 0 && x <= 99)) return 'Use whole numbers from 0 to 99.';
    let far = 0; nums.forEach((x, i) => { if (i <= far) far = Math.max(far, i + x); });
    return far >= nums.length - 1 || 'The jumps must be able to reach the last index.';
  },
};
