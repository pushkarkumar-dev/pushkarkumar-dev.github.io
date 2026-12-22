export default {
  tempt: 'If the middle number is higher than the next one, it is a peak, so return it right away.',
  swap: [['if (nums[m]>nums[m+1]) r=m;', 'if (nums[m]>nums[m+1]) return m;']],
  breaks: [[[3, 2, 1]]],
  hint: 'A peak has two sides. Which one is checked?',
  why: 'The shortcut never looks at the left neighbour. The number at m is above the next one, but the one before it is higher still.',
  legal: (nums) => {
    const n = nums.length; if (!n || n > 10) return 'Use 1 to 10 numbers.';
    if (nums.some((x, i) => i && x === nums[i - 1])) return 'Two neighbours must not be equal.';
    // any peak is a right answer, so an input where the two versions stop on two different real peaks proves nothing
    const find = (early) => { let l = 0, r = n - 1; while (l < r) { const m = (l + r) >> 1; if (nums[m] > nums[m + 1]) { if (early) return m; r = m; } else l = m + 1; } return l; };
    const a = find(false), b = find(true);
    return a === b || (b > 0 && nums[b - 1] > nums[b]) || 'There are two peaks here and each version finds one, so both are right. Try other numbers.';
  },
};
