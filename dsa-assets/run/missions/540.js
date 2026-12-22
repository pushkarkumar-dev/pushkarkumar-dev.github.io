export default {
  tempt: 'Leave out the line that makes m even. Comparing nums[m] with the next number already shows which side to take.',
  swap: [['    if (m % 2 == 1) m--;\n', '']],
  breaks: [[[1, 2, 2, 3, 3]]],
  hint: 'Move the single number, so that m lands on another part of a pair.',
  why: 'At an odd m the rule turns around: two equal numbers mean that the single one is on the left. The shortcut still goes right.',
  legal: (nums) => {
    if (!nums.length || nums.length > 11) return 'Use 1 to 11 numbers.';
    if (nums.some((x, i) => i && x < nums[i - 1])) return 'Keep nums sorted.';
    const n = [...new Set(nums)].map((x) => nums.filter((y) => y === x).length);
    return (n.every((c) => c <= 2) && n.filter((c) => c === 1).length === 1) || 'One number must be there once, and every other number exactly twice.';
  },
};
