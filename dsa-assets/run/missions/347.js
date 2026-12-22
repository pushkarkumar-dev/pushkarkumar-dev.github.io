export default {
  tempt: 'Every count has its own bucket, so put a new list in the bucket each time. No need to check if one is there.',
  swap: [['if (buckets[freq] == null) buckets[freq] = new ArrayList<>();', 'buckets[freq] = new ArrayList<>();']],
  breaks: [[[1, 2], 2], [[1, 1, 2, 2, 3], 2]],
  hint: 'What if two numbers appear equally often?',
  why: 'Two numbers with the same count share one bucket. The new list throws away the number that was already there.',
  legal: (nums, k) => {
    if (nums.length < 1 || nums.length > 10) return 'Use 1 to 10 numbers.';
    if (!nums.every((x) => Number.isInteger(x) && Math.abs(x) <= 10000)) return 'Every number must be from -10000 to 10000.';
    const n = {}; for (const x of nums) n[x] = (n[x] || 0) + 1;
    const top = Object.values(n).sort((a, b) => b - a);
    if (!Number.isInteger(k) || k < 1 || k > top.length) return 'k must be from 1 to the number of different values.';
    return k === top.length || top[k - 1] > top[k] || 'There must be no tie for the last place in the top k.';
  },
};
