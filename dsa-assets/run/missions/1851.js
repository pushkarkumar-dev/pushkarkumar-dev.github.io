export default {
  tempt: 'Take the queries in the order they come. Each answer goes to its own place, so sorting them is extra work.',
  swap: [['Arrays.sort(idx,(a,b)->queries[a]-queries[b]);\n', '']],
  breaks: [[[[1, 1]], [2, 1]], [[[3, 4]], [3, 1]]],
  hint: 'Look at the order of the queries in the example.',
  why: 'The heap only moves forward. After a large query, intervals a smaller one needs may be gone, and intervals that start too late are already in.',
  legal: (intervals, queries) => {
    if (!intervals.length || intervals.length > 8) return 'Use 1 to 8 intervals.';
    if (!intervals.every((v) => Array.isArray(v) && v.length === 2 && v.every(Number.isInteger))) return 'Each interval needs a start and an end.';
    if (!intervals.every(([l, r]) => l <= r)) return 'An interval cannot end before it starts.';
    if (!queries.length || queries.length > 8) return 'Use 1 to 8 queries.';
    return [...intervals.flat(), ...queries].every((x) => Number.isInteger(x) && x >= 1 && x <= 100) || 'Use whole numbers from 1 to 100.';
  },
};
