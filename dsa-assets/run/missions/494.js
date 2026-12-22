export default {
  tempt: 'The running total says everything about where we are, so use total alone as the key of the memo.',
  swap: [['int key=i*2001+total+1000;', 'int key=total+1000;']],
  breaks: [[[1, 1, 1, 1], 0]],
  hint: 'Use more numbers, so that the same total can come back later.',
  why: 'The same total can come up at different places in nums. The memo then returns a count made for another i, with other numbers still to add.',
  legal: (nums, target) => {
    if (nums.length < 1 || nums.length > 8) return 'Use 1 to 8 numbers.';
    if (!nums.every((x) => Number.isInteger(x) && x >= 0 && x <= 100)) return 'Every number must be from 0 to 100.';
    return (Number.isInteger(target) && Math.abs(target) <= 1000) || 'The target must be from -1000 to 1000.';
  },
};
