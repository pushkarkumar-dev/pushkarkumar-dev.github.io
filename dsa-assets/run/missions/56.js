export default {
  tempt: 'The intervals are sorted. When the next one overlaps cur, its end becomes the new end of cur.',
  swap: [['cur[1]=Math.max(cur[1],intervals[i][1]);', 'cur[1]=intervals[i][1];']],
  breaks: [[[[1, 5], [2, 3]]]],
  hint: 'Does an interval that starts later always end later?',
  why: 'The list is sorted by start, not by end. A short interval inside a long one makes cur[1] smaller, and the rest of the long one is lost.',
  legal: (intervals) => {
    if (!intervals.length || intervals.length > 8) return 'Use 1 to 8 intervals.';
    if (!intervals.every((v) => Array.isArray(v) && v.length === 2 && v.every((x) => Number.isInteger(x) && x >= 0 && x <= 99))) return 'Each interval needs two whole numbers from 0 to 99.';
    return intervals.every(([s, e]) => s <= e) || 'An interval cannot end before it starts.';
  },
};
