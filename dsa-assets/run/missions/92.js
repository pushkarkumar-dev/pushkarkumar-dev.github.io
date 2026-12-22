export default {
  tempt: 'Start pre at the first node and take one step less. It ends on the same node, right before the part to reverse.',
  swap: [['ListNode pre = dummy;', 'ListNode pre = head;'], ['i < left - 1;', 'i < left - 2;']],
  breaks: [[[1, 2, 3], 1, 2]],
  hint: 'Where can the part to reverse begin?',
  why: 'With left = 1 the node before the part is the dummy. Here pre is the first node, so that node stays in front and the wrong nodes are reversed.',
  legal: (head, left, right) => {
    if (!head.length || head.length > 10) return 'Use a list of 1 to 10 nodes.';
    if (!head.every((x) => Number.isInteger(x) && Math.abs(x) <= 500)) return 'Use whole numbers from -500 to 500.';
    if (![left, right].every((x) => Number.isInteger(x) && x >= 1 && x <= head.length)) return 'left and right must be positions in the list, counted from 1.';
    return left <= right || 'left cannot be larger than right.';
  },
};
