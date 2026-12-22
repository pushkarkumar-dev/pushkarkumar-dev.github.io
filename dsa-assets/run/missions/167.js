export default {
  tempt: 'A number bigger than the target can never be part of the pair, so move r past those first.',
  swap: [['    int sum = numbers[l] + numbers[r];', '    if (numbers[r] > target) { r--; continue; }\n    int sum = numbers[l] + numbers[r];']],
  breaks: [[[-1, 3], 2]],
  hint: 'What could you add to a big number to make it smaller?',
  why: 'With a negative number in the array, the other number of the pair can be bigger than the target. The shortcut skips it.',
  legal: (numbers, target) => {
    if (numbers.length < 2 || numbers.length > 10) return 'Use 2 to 10 numbers.';
    if (!numbers.every((x) => Number.isInteger(x) && Math.abs(x) <= 1000)) return 'Use whole numbers from -1000 to 1000.';
    if (!numbers.every((x, i) => !i || numbers[i - 1] <= x)) return 'Keep numbers sorted, smallest first.';
    let pairs = 0; numbers.forEach((x, i) => numbers.slice(i + 1).forEach((y) => { if (x + y === target) pairs++; }));
    return pairs === 1 || 'Exactly one pair of numbers must add up to the target.';
  },
};
