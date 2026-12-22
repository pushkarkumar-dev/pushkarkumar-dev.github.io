export default {
  tempt: 'If nothing comes after the group, the end of the list is reached. Stop there too, as with a missing kth node.',
  swap: [['if (kth==null) break;', 'if (kth==null || kth.next==null) break;']],
  breaks: [[[1, 2], 2]],
  hint: 'Compare the number of nodes in the example with k.',
  why: 'The last group is full, but no node follows it. The code stops before that group is reversed.',
  legal: (head, k) => {
    if (!head.length || head.length > 10) return 'Use a list of 1 to 10 nodes.';
    if (!head.every((x) => Number.isInteger(x) && x >= 0 && x <= 1000)) return 'Use whole numbers from 0 to 1000.';
    return (Number.isInteger(k) && k >= 1 && k <= head.length) || 'k must be from 1 to the number of nodes.';
  },
};
