export default {
  tempt: 'If a meeting starts after the earliest end, a room is free and nothing changes. The else part can go.',
  swap: [['rooms++; else j++;', 'rooms++;']],
  breaks: [[[[1, 2], [3, 5], [4, 6]]]],
  hint: 'One room is free again. How many meetings can take it?',
  why: 'Without j++ the code always looks at the first end, so the same free room is given to every later meeting.',
  legal: (intervals) => {
    if (!intervals.length || intervals.length > 8) return 'Use 1 to 8 meetings.';
    if (!intervals.every((v) => Array.isArray(v) && v.length === 2 && v.every(Number.isInteger))) return 'Each meeting needs a start and an end.';
    if (!intervals.every(([s, e]) => s < e)) return 'Each meeting must end after it starts.';
    return intervals.every(([s, e]) => s >= 0 && e <= 100) || 'Use times from 0 to 100.';
  },
};
