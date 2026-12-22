export default {
  tempt: 'Each meeting needs its own time, so the next start must be later than the last end. Check with <=.',
  swap: [['intervals[i][0]<intervals[i-1][1]', 'intervals[i][0]<=intervals[i-1][1]']],
  breaks: [[[[1, 2], [2, 3]]]],
  hint: 'How close together can two meetings be?',
  why: 'A meeting can start at the exact time the one before it ends. With <= the code calls that a clash.',
  legal: (intervals) => {
    if (intervals.length > 8) return 'Use at most 8 meetings.';
    if (!intervals.every((v) => Array.isArray(v) && v.length === 2 && v.every(Number.isInteger))) return 'Each meeting needs a start and an end.';
    if (!intervals.every(([s, e]) => s < e)) return 'Each meeting must end after it starts.';
    return intervals.every(([s, e]) => s >= 0 && e <= 100) || 'Use times from 0 to 100.';
  },
};
