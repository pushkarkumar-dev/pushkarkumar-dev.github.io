export default {
  tempt: 'Go on while either list still has digits. When both lists are finished, the sum is finished too.',
  swap: [['l1 != null || l2 != null || carry != 0', 'l1 != null || l2 != null']],
  breaks: [[[5], [5]], [[9, 9], [1]]],
  hint: 'The sum can be longer than both numbers.',
  why: 'The last digits leave a carry of 1, but no digits are left, so the loop ends and that 1 is never written.',
  legal: (l1, l2) => {
    for (const l of [l1, l2]) {
      if (!l.length || l.length > 8) return 'Each number needs 1 to 8 digits.';
      if (!l.every((x) => Number.isInteger(x) && x >= 0 && x <= 9)) return 'Each node must hold one digit from 0 to 9.';
      if (l.length > 1 && l.at(-1) === 0) return 'The last node cannot be 0, unless the whole number is 0.';
    }
    return true;
  },
};
