export default {
  tempt: 'Remove a digit only when a smaller digit comes after it. Those are the removals that make the number smaller.',
  swap: [['while (k-->0) stack.pop();\n', '']],
  breaks: [['12', 1], ['1324', 2]],
  hint: 'Find a number where the shortcut has no reason to remove anything.',
  why: 'When no smaller digit comes, nothing is popped and k can still be above 0. The rest must come off the end, where the largest digits are.',
  legal: (num, k) => {
    if (typeof num !== 'string' || !/^\d+$/.test(num)) return 'Use only digits in num.';
    if (num.length > 10) return 'Use at most 10 digits.';
    if (num.length > 1 && num[0] === '0') return 'Do not start num with a zero.';
    return (Number.isInteger(k) && k >= 1 && k <= num.length) || 'k must be at least 1, and at most the number of digits.';
  },
};
