export default {
  tempt: 'The map only has to remember which sums we have seen. Storing 1 for each sum is enough.',
  swap: [['map.merge(sum,1,Integer::sum);', 'map.put(sum,1);']],
  breaks: [[[0, 0], 0], [[1, -1, 1], 1]],
  hint: 'Can the running sum come back to a value it had before?',
  why: 'The same sum was seen more than once, and each time is the start of another subarray. The map says 1, so count is too small.',
  legal: (nums) => {
    if (!nums.length || nums.length > 10) return 'Use 1 to 10 numbers.';
    return nums.every((x) => Number.isInteger(x) && Math.abs(x) <= 1000) || 'Use whole numbers from -1000 to 1000.';
  },
};
