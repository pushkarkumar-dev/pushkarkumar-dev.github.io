export default {
  tempt: 'The list starts at head, so return head at the end. The dummy was only there to help the pointers.',
  swap: [['return dummy.next;', 'return head;']],
  breaks: [[[1, 2], 2], [[1], 1]],
  hint: 'Can the list ever start with a different node than before?',
  why: 'When the first node is removed, dummy.next moves on to the second one, but head still points at the removed node.',
  legal: (head, n) => {
    if (!head.length || head.length > 10) return 'Use a list of 1 to 10 nodes.';
    if (!head.every((x) => Number.isInteger(x) && Math.abs(x) <= 100)) return 'Use whole numbers from -100 to 100.';
    return (Number.isInteger(n) && n >= 1 && n <= head.length) || 'n must be from 1 to the number of nodes.';
  },
};
