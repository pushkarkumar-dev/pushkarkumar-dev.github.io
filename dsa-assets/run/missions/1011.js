export default {
  tempt: 'Start the search at l = 1. The loop will throw away every capacity that needs too many days.',
  swap: [['l=Arrays.stream(weights).max().getAsInt()', 'l=1']],
  breaks: [[[1, 5], 2]],
  hint: 'Think about one very heavy package and enough days.',
  why: 'The loop counts days, but never checks that one package fits. So a ship with capacity 1 can load a package of 5 on a new day.',
  legal: (weights, D) => {
    if (!weights.length || weights.length > 10) return 'Use 1 to 10 packages.';
    if (weights.some((w) => w < 1 || w > 500)) return 'Every weight must be from 1 to 500.';
    return (D >= 1 && D <= weights.length) || 'D must be from 1 to the number of packages.';
  },
};
