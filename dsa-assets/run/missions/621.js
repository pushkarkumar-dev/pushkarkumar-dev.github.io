export default {
  tempt: 'Put the other tasks into the idle slots. The answer is the number of tasks plus the idle slots that are left.',
  swap: [['Math.max(0, idleSlots)', 'idleSlots']],
  breaks: [['AABC', 1], ['AAB', 0]],
  hint: 'Try many different letters and a short cooldown.',
  why: 'When there are more other tasks than idle slots, idleSlots goes below zero. The answer is then smaller than the number of tasks.',
  legal: (tasks, n) => {
    if (!/^[A-Z]{1,12}$/.test(tasks)) return 'Use 1 to 12 capital letters as tasks.';
    return (Number.isInteger(n) && n >= 0 && n <= 20) || 'Keep n between 0 and 20.';
  },
};
