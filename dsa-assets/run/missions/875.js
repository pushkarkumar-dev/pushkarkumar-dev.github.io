export default {
  tempt: 'A pile takes p / m full hours, and then one more hour for the bananas that are left over.',
  swap: [['(p + m - 1) / m', 'p / m + 1']],
  breaks: [[[4], 2]],
  hint: 'Are there always bananas left over?',
  why: 'At speed 2, a pile of 4 is gone after exactly 2 hours. The shortcut counts 3, so it thinks speed 2 is too slow.',
  legal: (piles, h) => {
    if (!piles.length || piles.length > 10) return 'Use 1 to 10 piles.';
    if (piles.some((p) => p < 1 || p > 1000)) return 'Every pile needs 1 to 1000 bananas.';
    if (h > 10000) return 'Keep h at 10000 or less.';
    return h >= piles.length || 'h must be at least the number of piles.';
  },
};
