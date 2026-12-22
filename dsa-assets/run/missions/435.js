export default {
  tempt: 'Sort by start. Then go from left to right and keep each interval that fits after the last one you kept.',
  swap: [['(a,b)->a[1]-b[1]', '(a,b)->a[0]-b[0]']],
  breaks: [[[[1, 4], [2, 3], [3, 4]]]],
  hint: 'One long interval can be in the way of many short ones.',
  why: 'The interval that starts first can end very late. The shortcut keeps it, and then it must remove every interval that overlaps it.',
  legal: (intervals) => {
    if (!intervals.length || intervals.length > 8) return 'Use 1 to 8 intervals.';
    if (!intervals.every((v) => Array.isArray(v) && v.length === 2 && v.every((x) => Number.isInteger(x) && Math.abs(x) <= 99))) return 'Each interval needs two whole numbers from -99 to 99.';
    return intervals.every(([s, e]) => s < e) || 'Each interval must end after it starts.';
  },
};
