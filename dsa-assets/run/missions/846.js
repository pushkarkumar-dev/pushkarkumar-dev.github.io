export default {
  tempt: 'No need to keep the cards sorted. Start each group with the first card in your hand and count up from there.',
  swap: [
    ['TreeMap<Integer,Integer> cnt=new TreeMap<>();', 'Map<Integer,Integer> cnt=new LinkedHashMap<>(); // keeps the order of the hand'],
    ['cnt.firstKey()', 'cnt.keySet().iterator().next()'],
  ],
  breaks: [[[2, 1], 2]],
  hint: 'The same cards can lie in your hand in another order.',
  why: 'The smallest card left can only be the first of its group. The shortcut can start with a bigger card, and then the smaller one has no group.',
  legal: (hand, groupSize) => {
    if (!hand.length || hand.length > 10) return 'Use 1 to 10 cards.';
    if (!hand.every((x) => Number.isInteger(x) && x >= 0 && x <= 99)) return 'Use whole numbers from 0 to 99 as cards.';
    return (Number.isInteger(groupSize) && groupSize >= 1 && groupSize <= hand.length) || 'Keep groupSize between 1 and the number of cards.';
  },
};
