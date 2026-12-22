export default {
  tempt: 'We want the last value that was saved before the asked time, so look at timestamp - 1 and below.',
  swap: [['floorEntry(timestamp)', 'floorEntry(timestamp - 1)']],
  breaks: ['set("a", "x", 1); return get("a", 1);', 'set("a", "x", 1); set("a", "y", 2); return get("a", 2);'],
  hint: 'Which asked times are on the edge between before and after?',
  why: 'A value saved at exactly the asked time counts too. The shortcut looks only at smaller times, so it misses that value.',
};
