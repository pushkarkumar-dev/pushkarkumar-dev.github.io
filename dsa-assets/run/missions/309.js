export default {
  tempt: 'You only earn money when you sell, so the best plan ends with a sale. Return sold and leave rest out.',
  swap: [['return Math.max(sold,rest);', 'return sold;']],
  breaks: [[[1, 3, 2]], [[2, 1]]],
  hint: 'What if the last day is a bad day to sell?',
  why: 'sold only covers a sale on the very last day. When the best sale is earlier, or there is no good sale, the best result is in rest.',
  legal: (prices) => {
    if (prices.length < 1 || prices.length > 10) return 'Use 1 to 10 prices.';
    return prices.every((p) => Number.isInteger(p) && p >= 0 && p <= 1000) || 'Every price must be from 0 to 1000.';
  },
};
