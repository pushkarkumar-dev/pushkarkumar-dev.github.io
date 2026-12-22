export default {
  tempt: 'Add the new interval when you meet the first interval that starts after it. The loop then does all the work.',
  swap: [['\nif(!inserted) res.add(newInterval);', '']],
  breaks: [[[[1, 2]], [3, 4]]],
  hint: 'Think about all the places where the new interval can land.',
  why: 'The loop adds newInterval only when it meets an interval that starts after it. If there is none, the new interval never gets into res.',
  legal: (intervals, newInterval) => {
    const ok = (v) => Array.isArray(v) && v.length === 2 && v.every((x) => Number.isInteger(x) && x >= 0 && x <= 99);
    if (intervals.length > 8) return 'Use at most 8 intervals.';
    if (!intervals.every(ok) || !ok(newInterval)) return 'Each interval needs two whole numbers from 0 to 99.';
    if (![...intervals, newInterval].every(([s, e]) => s <= e)) return 'An interval cannot end before it starts.';
    return intervals.every((v, i) => !i || intervals[i - 1][1] < v[0]) || 'Keep the intervals sorted, with no overlap between them.';
  },
};
