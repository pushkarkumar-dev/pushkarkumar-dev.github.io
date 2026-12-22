export default {
  tempt: 'If the car drives from start to the last station and the tank never runs dry, start is the answer.',
  swap: [['return total>=0 ? start : -1;', 'return start<gas.length ? start : -1;']],
  breaks: [[[1, 2], [3, 1]]],
  hint: 'What if there is not enough gas for the whole circle?',
  why: 'The car must also drive from the last station back around to start. Only total shows if there is enough gas for that part.',
  legal: (gas, cost) => {
    if (!gas.length || gas.length > 10) return 'Use 1 to 10 stations.';
    if (gas.length !== cost.length) return 'Give gas and cost the same number of stations.';
    return [...gas, ...cost].every((x) => Number.isInteger(x) && x >= 0 && x <= 99) || 'Use whole numbers from 0 to 99.';
  },
};
